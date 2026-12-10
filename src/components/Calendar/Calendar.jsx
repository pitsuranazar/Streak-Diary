import { useState } from 'react';
import { formatDateKey, canEditDate, moodToGrayColor } from '../../hooks/useDiary';
import DayModal from './DayModal';
import styles from './Calendar.module.css';

export default function Calendar({
    entries = {},
    tags = [],
    streak = 0,
    onSaveEntry,
    onAddTag,
}) {
    const [viewDate, setViewDate] = useState(() => new Date());
    const [selectedDateKey, setSelectedDateKey] = useState(null);

    const weekDays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

    const currentYear = viewDate.getFullYear();
    const currentMonth = viewDate.getMonth();

    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
    const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay();
    const emptyDaysCount = (firstDayIndex + 6) % 7;

    const today = new Date();

    const isToday = (day) => {
        return (
            day === today.getDate() &&
            currentMonth === today.getMonth() &&
            currentYear === today.getFullYear()
        );
    };

    const handlePrevMonth = () => {
        setViewDate(new Date(currentYear, currentMonth - 1, 1));
    };

    const handleNextMonth = () => {
        setViewDate(new Date(currentYear, currentMonth + 1, 1));
    };

    const monthTitle = viewDate.toLocaleDateString('uk-UA', {
        month: 'long',
        year: 'numeric',
    });

    const handleDayClick = (day) => {
        if (!onSaveEntry) return;
        const clickedDate = new Date(currentYear, currentMonth, day);
        setSelectedDateKey(formatDateKey(clickedDate));
    };

    const formatDisplayDate = (key) => {
        const [y, m, d] = key.split('-');
        return `${d}.${m}.${y}`;
    };

    const tagsMap = Object.fromEntries(tags.map((t) => [t.id, t]));

    return (
        <>
            <div className={styles.calendarCard}>
                <div className={styles.streakBar}>
                    <span>Натисніть на сьогоднішній або вчорашній день для запису</span>
                    <span className={styles.streakBadge}>🔥 Серія: {streak} дн.</span>
                </div>

                <div className={styles.calendarHeader}>
                    <button
                        type="button"
                        className={styles.navBtn}
                        onClick={handlePrevMonth}
                    >
                        ‹ Попередній
                    </button>
                    <span className={styles.monthTitle}>{monthTitle}</span>
                    <button
                        type="button"
                        className={styles.navBtn}
                        onClick={handleNextMonth}
                    >
                        Наступний ›
                    </button>
                </div>

                <div className={styles.grid}>
                    {weekDays.map((day) => (
                        <div key={day} className={styles.weekDay}>
                            {day}
                        </div>
                    ))}

                    {Array.from({ length: emptyDaysCount }).map((_, idx) => (
                        <div key={`empty-${idx}`} className={styles.emptyCell} />
                    ))}

                    {Array.from({ length: daysInMonth }, (_, idx) => idx + 1).map((day) => {
                        const cellDate = new Date(currentYear, currentMonth, day);
                        const dateKey = formatDateKey(cellDate);
                        const entry = entries[dateKey];
                        const highlighted = isToday(day);

                        const cellStyle = entry
                            ? { backgroundColor: moodToGrayColor(entry.mood) }
                            : undefined;

                        const textContrastClass = entry
                            ? entry.mood < 45
                                ? styles.cellLightText
                                : styles.cellDarkText
                            : '';

                        return (
                            <div
                                key={day}
                                style={cellStyle}
                                onClick={() => handleDayClick(day)}
                                className={`${styles.dayCell} ${textContrastClass} ${
                                    highlighted ? styles.cellHighlighted : ''
                                }`}
                                title={entry?.note || `Запис за ${formatDisplayDate(dateKey)}`}
                            >
                                <span>{day}</span>
                                {entry?.tagIds?.length > 0 && (
                                    <div className={styles.dotsRow}>
                                        {entry.tagIds.slice(0, 3).map((tid) => {
                                            const tag = tagsMap[tid];
                                            if (!tag) return null;
                                            return (
                                                <span
                                                    key={tid}
                                                    className={styles.tagDot}
                                                    style={{ backgroundColor: tag.color }}
                                                />
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            {selectedDateKey && (
                <DayModal
                    dateKey={selectedDateKey}
                    displayDate={formatDisplayDate(selectedDateKey)}
                    entry={entries[selectedDateKey]}
                    tags={tags}
                    editable={canEditDate(selectedDateKey)}
                    onClose={() => setSelectedDateKey(null)}
                    onSave={onSaveEntry}
                    onAddTag={onAddTag}
                />
            )}
        </>
    );
}
