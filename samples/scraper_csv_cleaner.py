#!/usr/bin/env python3
"""
Webスクレイピング＆CSV整形パイプライン（サンプル実装）
------------------------------------------------------
用途:
  HTMLから商品・店舗リストを抽出し、全角半角正規化・価格数値化・
  表記ゆれ統一・重複除去を行ったうえで、Excelで文字化けしない
  UTF-8 (BOM付き) CSV を出力する。

技術・運用上の配慮:
  - 実行前に対象サイトの利用規約および robots.txt を確認する設計
  - サーバー負荷を抑えるリクエスト間隔（REQUEST_INTERVAL_SEC）とリトライ制御
"""

from __future__ import annotations

import csv
import re
import time
import unicodedata
from dataclasses import dataclass, asdict
from pathlib import Path
from typing import Iterable
from urllib.robotparser import RobotFileParser

import requests
from bs4 import BeautifulSoup

REQUEST_INTERVAL_SEC = 1.5
USER_AGENT = "SampleDataCollectorBot/1.0 (+https://example.com/bot-info)"


@dataclass
class CleanedItem:
    sku: str
    title: str
    category: str
    price_jpy: int | None
    stock_status: str
    note: str


def can_fetch_url(base_url: str, target_url: str) -> bool:
    """robots.txt を確認し、取得許可があるか判定する。"""
    rp = RobotFileParser()
    rp.set_url(f"{base_url.rstrip('/')}/robots.txt")
    rp.read()
    return rp.can_fetch(USER_AGENT, target_url)


def fetch_html_with_retry(url: str, retries: int = 3) -> str:
    """負荷を抑えた間隔制御・リトライ付きHTML取得。"""
    headers = {"User-Agent": USER_AGENT}
    for attempt in range(1, retries + 1):
        try:
            resp = requests.get(url, headers=headers, timeout=15)
            resp.raise_for_status()
            resp.encoding = resp.apparent_encoding
            time.sleep(REQUEST_INTERVAL_SEC)
            return resp.text
        except requests.RequestException:
            if attempt == retries:
                raise
            time.sleep(REQUEST_INTERVAL_SEC * attempt)
    return ""


def normalize_text(value: str | None) -> str:
    """NFKC正規化＋余分な改行・連続空白を単一スペースに整形。"""
    if not value:
        return ""
    normalized = unicodedata.normalize("NFKC", value)
    return re.sub(r"\s+", " ", normalized).strip()


def normalize_price(value: str | None) -> int | None:
    """全角数字・通貨記号・カンマが混在する価格文字列を整数へ変換。"""
    text = normalize_text(value)
    digits = re.sub(r"[^0-9]", "", text)
    return int(digits) if digits else None


def normalize_stock(value: str | None) -> str:
    """在庫ステータスの表記ゆれを統一。"""
    text = normalize_text(value)
    if any(k in text for k in ("売切", "売り切れ", "在庫なし", "欠品", "×")):
        return "在庫なし"
    if any(k in text for k in ("残", "わずか", "△")):
        return "残りわずか"
    return "在庫あり"


def parse_and_clean_html(html: str, deduplicate: bool = True) -> list[CleanedItem]:
    """HTMLを解析してクレンジング済みレコード一覧を返す。"""
    soup = BeautifulSoup(html, "html.parser")
    seen_keys: set[tuple[str, str]] = set()
    cleaned: list[CleanedItem] = []

    for card in soup.select(".product-card"):
        sku = normalize_text(card.get("data-sku", ""))
        title = normalize_text(card.select_one(".title").get_text() if card.select_one(".title") else "")
        category = normalize_text(card.select_one(".cat").get_text() if card.select_one(".cat") else "未分類")
        price = normalize_price(card.select_one(".price").get_text() if card.select_one(".price") else "")
        stock = normalize_stock(card.select_one(".stock").get_text() if card.select_one(".stock") else "")
        note = normalize_text(card.select_one(".note").get_text() if card.select_one(".note") else "")

        if not title:
            continue

        dedup_key = (sku or title, str(price))
        if deduplicate and dedup_key in seen_keys:
            continue
        seen_keys.add(dedup_key)

        cleaned.append(
            CleanedItem(
                sku=sku or "N/A",
                title=title,
                category=category,
                price_jpy=price,
                stock_status=stock,
                note=note,
            )
        )
    return cleaned


def export_excel_friendly_csv(items: Iterable[CleanedItem], output_path: Path) -> None:
    """Excelで文字化けしない UTF-8 with BOM でCSV出力する。"""
    fieldnames = ["sku", "title", "category", "price_jpy", "stock_status", "note"]
    with output_path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for item in items:
            writer.writerow(asdict(item))
