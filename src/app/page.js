"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import styles from "./page.module.css";
import { defaultCards, categoryLabels, categoryEmoji } from "../data/cards";

const STORAGE_KEY = "sanpo-custom-cards";

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function loadCards() {
  if (typeof window === "undefined") return defaultCards;
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch {}
  }
  return defaultCards;
}

export default function Home() {
  const [customCards, setCustomCards] = useState(defaultCards);
  const [selected, setSelected] = useState({
    place: true,
    mission: true,
    constraint: true,
  });
  const [results, setResults] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(null); // "place" | "mission" | "constraint" | null
  const [newItem, setNewItem] = useState("");
  const [preview, setPreview] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    setCustomCards(loadCards());
  }, []);

  function saveCards(updated) {
    setCustomCards(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  }

  const anySelected = Object.values(selected).some(Boolean);

  function toggleCategory(key) {
    setSelected((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function spin() {
    const newResults = {};
    if (selected.place) newResults.place = pickRandom(customCards.place);
    if (selected.mission) newResults.mission = pickRandom(customCards.mission);
    if (selected.constraint) newResults.constraint = pickRandom(customCards.constraint);
    setResults(newResults);
  }

  function reSpin(key) {
    setResults((prev) => ({
      ...prev,
      [key]: pickRandom(customCards[key]),
    }));
  }

  function addItem() {
    if (!newItem.trim() || !showEditModal) return;
    const updated = {
      ...customCards,
      [showEditModal]: [...customCards[showEditModal], newItem.trim()],
    };
    saveCards(updated);
    setNewItem("");
  }

  function deleteItem(category, index) {
    if (customCards[category].length <= 1) return;
    const updated = {
      ...customCards,
      [category]: customCards[category].filter((_, i) => i !== index),
    };
    saveCards(updated);
  }

  function resetCards(category) {
    const updated = {
      ...customCards,
      [category]: [...defaultCards[category]],
    };
    saveCards(updated);
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target.result);
    reader.readAsDataURL(file);
  }

  function saveAchievement() {
    if (!preview || !results) return;
    const history = JSON.parse(localStorage.getItem("sanpo-history") || "[]");
    history.unshift({
      id: Date.now(),
      date: new Date().toISOString(),
      results,
      photo: preview,
    });
    localStorage.setItem("sanpo-history", JSON.stringify(history));
    setShowModal(false);
    setPreview(null);
    setResults(null);
    if (fileRef.current) fileRef.current.value = "";
    alert("保存しました！");
  }

  const cardStyleMap = {
    place: styles.cardPlace,
    mission: styles.cardMission,
    constraint: styles.cardConstraint,
  };

  const toggleStyleMap = {
    place: styles.togglePlace,
    mission: styles.toggleMission,
    constraint: styles.toggleConstraint,
  };

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>さんぽガチャ</h1>

      {/* カテゴリ選択 */}
      <div className={styles.toggles}>
        {Object.keys(defaultCards).map((key) => (
          <label
            key={key}
            className={`${styles.toggle} ${toggleStyleMap[key]} ${
              selected[key] ? styles.toggleActive : ""
            }`}
          >
            <input
              type="checkbox"
              checked={selected[key]}
              onChange={() => toggleCategory(key)}
            />
            {categoryEmoji[key]} {categoryLabels[key]}
          </label>
        ))}
      </div>

      {/* ガチャボタン */}
      <button
        className={styles.gachaBtn}
        onClick={spin}
        disabled={!anySelected}
      >
        ガチャを回す！
      </button>

      {/* 結果表示 */}
      {results ? (
        <>
          <div className={styles.results}>
            {Object.entries(results).map(([key, value]) => (
              <div key={key} className={`${styles.card} ${cardStyleMap[key]}`}>
                <div className={styles.cardLabel}>
                  {categoryEmoji[key]} {categoryLabels[key]}
                </div>
                <div className={styles.cardText}>{value}</div>
                <button
                  className={styles.reSpinBtn}
                  onClick={() => reSpin(key)}
                >
                  このカテゴリだけ回す
                </button>
              </div>
            ))}
          </div>

          <div className={styles.actions}>
            <button className={styles.retryBtn} onClick={spin}>
              全部もう一回！
            </button>
            <button
              className={styles.achieveBtn}
              onClick={() => setShowModal(true)}
            >
              達成！写真を撮る
            </button>
          </div>
        </>
      ) : (
        <p className={styles.empty}>
          回したいカテゴリを選んで
          <br />
          ガチャを回そう！
        </p>
      )}

      {/* 下部リンク */}
      <div className={styles.bottomLinks}>
        <Link href="/history" className={styles.historyLink}>
          達成履歴を見る
        </Link>
        <div className={styles.editButtons}>
          {Object.keys(defaultCards).map((key) => (
            <button
              key={key}
              className={`${styles.editBtn} ${toggleStyleMap[key]}`}
              onClick={() => setShowEditModal(key)}
            >
              {categoryEmoji[key]} {categoryLabels[key]}を編集
            </button>
          ))}
        </div>
      </div>

      {/* 写真モーダル */}
      {showModal && (
        <div className={styles.modalOverlay} onClick={() => setShowModal(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2>達成の証拠写真</h2>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className={styles.fileInput}
            />
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="プレビュー" className={styles.preview} />
            )}
            <div className={styles.modalActions}>
              <button
                className={styles.cancelBtn}
                onClick={() => {
                  setShowModal(false);
                  setPreview(null);
                  if (fileRef.current) fileRef.current.value = "";
                }}
              >
                キャンセル
              </button>
              <button
                className={styles.saveBtn}
                onClick={saveAchievement}
                disabled={!preview}
              >
                保存する
              </button>
            </div>
          </div>
        </div>
      )}

      {/* お題編集モーダル */}
      {showEditModal && (
        <div className={styles.modalOverlay} onClick={() => setShowEditModal(null)}>
          <div className={styles.editModal} onClick={(e) => e.stopPropagation()}>
            <h2>
              {categoryEmoji[showEditModal]} {categoryLabels[showEditModal]}のお題を編集
            </h2>

            <div className={styles.addRow}>
              <input
                type="text"
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addItem()}
                placeholder="新しいお題を入力..."
                className={styles.addInput}
              />
              <button
                className={styles.addBtn}
                onClick={addItem}
                disabled={!newItem.trim()}
              >
                追加
              </button>
            </div>

            <ul className={styles.itemList}>
              {customCards[showEditModal].map((item, i) => (
                <li key={i} className={styles.itemRow}>
                  <span className={styles.itemText}>{item}</span>
                  <button
                    className={styles.itemDeleteBtn}
                    onClick={() => deleteItem(showEditModal, i)}
                    disabled={customCards[showEditModal].length <= 1}
                  >
                    x
                  </button>
                </li>
              ))}
            </ul>

            <div className={styles.editModalFooter}>
              <button
                className={styles.resetBtn}
                onClick={() => resetCards(showEditModal)}
              >
                初期状態に戻す
              </button>
              <button
                className={styles.closeBtn}
                onClick={() => setShowEditModal(null)}
              >
                閉じる
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
