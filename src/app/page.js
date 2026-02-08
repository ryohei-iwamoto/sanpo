"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import styles from "./page.module.css";
import { defaultCards, categoryLabels, categoryEmoji } from "../data/cards";
import { compressImage } from "../lib/compressImage";

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export default function Home() {
  // cards: { place: [{id, text}], mission: [...], constraint: [...] }
  const [cards, setCards] = useState(null);
  const [selected, setSelected] = useState({
    place: true,
    mission: true,
    constraint: true,
  });
  const [results, setResults] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(null);
  const [newItem, setNewItem] = useState("");
  const [preview, setPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const cameraRef = useRef(null);
  const galleryRef = useRef(null);
  const selectedFileRef = useRef(null);

  useEffect(() => {
    fetch("/api/cards")
      .then((r) => r.json())
      .then(setCards)
      .catch(() => {
        // API失敗時はデフォルトカードをフォールバック
        const fallback = {};
        for (const [k, v] of Object.entries(defaultCards)) {
          fallback[k] = v.map((text, i) => ({ id: i, text }));
        }
        setCards(fallback);
      });
  }, []);

  const anySelected = Object.values(selected).some(Boolean);
  const loading = cards === null;

  function toggleCategory(key) {
    setSelected((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function spin() {
    if (!cards) return;
    const newResults = {};
    if (selected.place) newResults.place = pickRandom(cards.place).text;
    if (selected.mission) newResults.mission = pickRandom(cards.mission).text;
    if (selected.constraint)
      newResults.constraint = pickRandom(cards.constraint).text;
    setResults(newResults);
  }

  function reSpin(key) {
    if (!cards) return;
    setResults((prev) => ({
      ...prev,
      [key]: pickRandom(cards[key]).text,
    }));
  }

  async function addItem() {
    if (!newItem.trim() || !showEditModal) return;
    try {
      const res = await fetch("/api/cards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: showEditModal, text: newItem.trim() }),
      });
      const item = await res.json();
      setCards((prev) => ({
        ...prev,
        [showEditModal]: [...prev[showEditModal], item],
      }));
      setNewItem("");
    } catch {}
  }

  async function deleteItem(category, cardId) {
    if (cards[category].length <= 1) return;
    try {
      await fetch(`/api/cards/${cardId}`, { method: "DELETE" });
      setCards((prev) => ({
        ...prev,
        [category]: prev[category].filter((c) => c.id !== cardId),
      }));
    } catch {}
  }

  async function resetCards(category) {
    try {
      const res = await fetch("/api/cards/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category }),
      });
      const items = await res.json();
      setCards((prev) => ({
        ...prev,
        [category]: items,
      }));
    } catch {}
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    selectedFileRef.current = file;
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target.result);
    reader.readAsDataURL(file);
  }

  async function saveAchievement() {
    if (!selectedFileRef.current || !results) return;
    setSaving(true);
    try {
      // 画像を圧縮
      const compressed = await compressImage(selectedFileRef.current);

      // Blob にアップロード
      const formData = new FormData();
      formData.append("file", compressed, "photo.jpg");
      const uploadRes = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const { url } = await uploadRes.json();

      // 履歴を保存
      await fetch("/api/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ results, photo_url: url }),
      });

      setShowModal(false);
      setPreview(null);
      setResults(null);
      selectedFileRef.current = null;
      if (cameraRef.current) cameraRef.current.value = "";
      if (galleryRef.current) galleryRef.current.value = "";
      alert("保存しました！");
    } catch {
      alert("保存に失敗しました");
    } finally {
      setSaving(false);
    }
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
        disabled={!anySelected || loading}
      >
        {loading ? "読み込み中..." : "ガチャを回す！"}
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
        !loading && (
          <p className={styles.empty}>
            回したいカテゴリを選んで
            <br />
            ガチャを回そう！
          </p>
        )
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
        <div
          className={styles.modalOverlay}
          onClick={() => setShowModal(false)}
        >
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <h2>達成の証拠写真</h2>
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className={styles.hiddenInput}
            />
            <input
              ref={galleryRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className={styles.hiddenInput}
            />
            {preview ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview}
                  alt="プレビュー"
                  className={styles.preview}
                />
                <button
                  className={styles.changePhotoBtn}
                  onClick={() => {
                    setPreview(null);
                    selectedFileRef.current = null;
                    if (cameraRef.current) cameraRef.current.value = "";
                    if (galleryRef.current) galleryRef.current.value = "";
                  }}
                >
                  写真を変更する
                </button>
              </>
            ) : (
              <div className={styles.photoChoices}>
                <button
                  className={styles.photoChoiceBtn}
                  onClick={() => cameraRef.current?.click()}
                >
                  <span className={styles.photoChoiceIcon}>📷</span>
                  <span>カメラで撮影</span>
                </button>
                <button
                  className={styles.photoChoiceBtn}
                  onClick={() => galleryRef.current?.click()}
                >
                  <span className={styles.photoChoiceIcon}>🖼️</span>
                  <span>ギャラリーから選択</span>
                </button>
              </div>
            )}
            <div className={styles.modalActions}>
              <button
                className={styles.cancelBtn}
                onClick={() => {
                  setShowModal(false);
                  setPreview(null);
                  selectedFileRef.current = null;
                  if (cameraRef.current) cameraRef.current.value = "";
                  if (galleryRef.current) galleryRef.current.value = "";
                }}
              >
                キャンセル
              </button>
              <button
                className={styles.saveBtn}
                onClick={saveAchievement}
                disabled={!preview || saving}
              >
                {saving ? "保存中..." : "保存する"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* お題編集モーダル */}
      {showEditModal && cards && (
        <div
          className={styles.modalOverlay}
          onClick={() => setShowEditModal(null)}
        >
          <div
            className={styles.editModal}
            onClick={(e) => e.stopPropagation()}
          >
            <h2>
              {categoryEmoji[showEditModal]}{" "}
              {categoryLabels[showEditModal]}のお題を編集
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
              {cards[showEditModal].map((item) => (
                <li key={item.id} className={styles.itemRow}>
                  <span className={styles.itemText}>{item.text}</span>
                  <button
                    className={styles.itemDeleteBtn}
                    onClick={() => deleteItem(showEditModal, item.id)}
                    disabled={cards[showEditModal].length <= 1}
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
