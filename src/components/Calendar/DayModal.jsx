import { useState } from 'react';
import { moodToGrayColor } from '../../hooks/useDiary';
import styles from './DayModal.module.css';

export default function DayModal({
    dateKey,
    displayDate,
    entry,
    tags,
    editable,
    onClose,
    onSave,
    onAddTag,
}) {
    const [note, setNote] = useState(entry?.note || '');
    const [mood, setMood] = useState(typeof entry?.mood === 'number' ? entry.mood : 70);
    const [selectedTagIds, setSelectedTagIds] = useState(entry?.tagIds || []);
    const [isPublic, setIsPublic] = useState(Boolean(entry?.isPublic));
    const [newTagName, setNewTagName] = useState('');
    const [newTagColor, setNewTagColor] = useState('#5450e4');

    const toggleTag = (tagId) => {
        if (!editable) return;
        setSelectedTagIds((prev) =>
            prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId],
        );
    };

    const handleCreateTag = async () => {
        if (!newTagName.trim()) return;
        const created = await onAddTag({ name: newTagName, color: newTagColor });
        if (created) {
            setSelectedTagIds((prev) => [...prev, created.id]);
            setNewTagName('');
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!editable) {
            onClose();
            return;
        }
        await onSave(dateKey, {
            note: note.trim(),
            mood,
            tagIds: selectedTagIds,
            isPublic,
        });
        onClose();
    };

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
                <button
                    type="button"
                    className={styles.closeBtn}
                    onClick={onClose}
                    aria-label="Закрити"
                >
                    ✕
                </button>

                <h3 className={styles.title}>Запис за {displayDate}</h3>

                {!editable && (
                    <div className={styles.lockNotice}>
                        За правилами Streak Diary заповнювати або змінювати можна лише сьогоднішній та вчорашній день.
                    </div>
                )}

                <form onSubmit={handleSubmit} className={styles.section}>
                    {/* Оцінка дня (повзунок від чорного до білого) */}
                    <div className={styles.section}>
                        <label className={styles.label} htmlFor="day-mood">
                            <span>Оцінка дня (від чорного до білого)</span>
                            <span>{mood}%</span>
                        </label>
                        <div className={styles.moodRow}>
                            <input
                                id="day-mood"
                                type="range"
                                min="0"
                                max="100"
                                value={mood}
                                disabled={!editable}
                                onChange={(e) => setMood(Number(e.target.value))}
                                className={styles.moodSlider}
                            />
                            <div
                                className={styles.moodPreview}
                                style={{ backgroundColor: moodToGrayColor(mood) }}
                                title={`Оцінка: ${mood}%`}
                            />
                        </div>
                    </div>

                    {/* Нотатка дня */}
                    <div className={styles.section}>
                        <label className={styles.label} htmlFor="day-note">
                            Що відбувалося цього дня?
                        </label>
                        <textarea
                            id="day-note"
                            className={styles.textarea}
                            placeholder={editable ? 'Опишіть головні події дня...' : 'Запис відсутній'}
                            value={note}
                            disabled={!editable}
                            onChange={(e) => setNote(e.target.value)}
                        />
                    </div>

                    {/* Кастомні теги */}
                    <div className={styles.section}>
                        <span className={styles.label}>Примітки (теги)</span>
                        <div className={styles.tagsWrap}>
                            {tags.map((tag) => {
                                const selected = selectedTagIds.includes(tag.id);
                                return (
                                    <button
                                        key={tag.id}
                                        type="button"
                                        disabled={!editable}
                                        className={`${styles.tagBtn} ${
                                            selected ? styles.tagBtnSelected : ''
                                        }`}
                                        onClick={() => toggleTag(tag.id)}
                                    >
                                        <span
                                            className={styles.tagDot}
                                            style={{ backgroundColor: tag.color }}
                                        />
                                        <span>{tag.name}</span>
                                    </button>
                                );
                            })}
                        </div>

                        {editable && (
                            <div className={styles.newTagRow}>
                                <input
                                    type="text"
                                    className={styles.newTagInput}
                                    placeholder="Новий тег (напр. Шахи)..."
                                    value={newTagName}
                                    onChange={(e) => setNewTagName(e.target.value)}
                                />
                                <input
                                    type="color"
                                    className={styles.colorInput}
                                    value={newTagColor}
                                    onChange={(e) => setNewTagColor(e.target.value)}
                                    aria-label="Колір тегу"
                                />
                                <button
                                    type="button"
                                    className={styles.addTagBtn}
                                    onClick={handleCreateTag}
                                >
                                    + Додати
                                </button>
                            </div>
                        )}
                    </div>

                    {editable && (
                        <label className={styles.checkboxRow}>
                            <input
                                type="checkbox"
                                checked={isPublic}
                                onChange={(e) => setIsPublic(e.target.checked)}
                            />
                            <span>Опублікувати запис у глобальній стрічці</span>
                        </label>
                    )}

                    <div className={styles.actions}>
                        <button type="button" className={styles.cancelBtn} onClick={onClose}>
                            Закрити
                        </button>
                        {editable && (
                            <button type="submit" className={styles.saveBtn}>
                                Зберегти
                            </button>
                        )}
                    </div>
                </form>
            </div>
        </div>
    );
}
