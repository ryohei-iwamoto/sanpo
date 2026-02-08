"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import styles from "./page.module.css";
import { categoryLabels, categoryEmoji } from "../../data/cards";

export default function HistoryPage() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/history")
      .then((r) => r.json())
      .then(setHistory)
      .catch(() => setHistory([]))
      .finally(() => setLoading(false));
  }, []);

  async function deleteEntry(id) {
    try {
      await fetch(`/api/history/${id}`, { method: "DELETE" });
      setHistory((prev) => prev.filter((h) => h.id !== id));
    } catch {}
  }

  function formatDate(iso) {
    const d = new Date(iso);
    return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
  }

  const tagStyleMap = {
    place: styles.tagPlace,
    mission: styles.tagMission,
    constraint: styles.tagConstraint,
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Link href="/" className={styles.backLink}>
          ←
        </Link>
        <h1 className={styles.title}>達成履歴</h1>
      </div>

      {loading ? (
        <p className={styles.empty}>読み込み中...</p>
      ) : history.length === 0 ? (
        <p className={styles.empty}>
          まだ達成履歴がありません
          <br />
          さんぽガチャに挑戦しよう！
        </p>
      ) : (
        <div className={styles.list}>
          {history.map((entry) => (
            <div key={entry.id} className={styles.entry}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={entry.photo_url}
                alt="達成写真"
                className={styles.entryPhoto}
              />
              <div className={styles.entryBody}>
                <div className={styles.entryDate}>
                  {formatDate(entry.date)}
                </div>
                <div className={styles.entryCards}>
                  {Object.entries(entry.results).map(([key, value]) => (
                    <span
                      key={key}
                      className={`${styles.tag} ${tagStyleMap[key]}`}
                    >
                      {categoryEmoji[key]} {value}
                    </span>
                  ))}
                </div>
                <button
                  className={styles.deleteBtn}
                  onClick={() => deleteEntry(entry.id)}
                >
                  削除
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
