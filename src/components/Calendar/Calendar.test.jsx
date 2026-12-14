import { render, screen, fireEvent } from '@testing-library/react';
import Calendar from './Calendar';
import { formatDateKey } from '../../hooks/useDiary';

describe('Calendar', () => {
    it('відображає поточний місяць, серію та перемикає місяці', () => {
        const todayKey = formatDateKey(new Date());
        const onSaveEntry = vi.fn();

        render(
            <Calendar
                entries={{
                    [todayKey]: { dateKey: todayKey, note: 'Гарний день', mood: 80, tagIds: ['t1'] },
                }}
                tags={[{ id: 't1', name: 'Спорт', color: '#10b981' }]}
                streak={3}
                onSaveEntry={onSaveEntry}
                onAddTag={vi.fn()}
            />,
        );

        expect(screen.getByText('🔥 Серія: 3 дн.')).toBeInTheDocument();
        expect(screen.getByText('Пн')).toBeInTheDocument();

        const prevBtn = screen.getByText('‹ Попередній');
        const nextBtn = screen.getByText('Наступний ›');
        fireEvent.click(prevBtn);
        fireEvent.click(nextBtn);

        // Клік по сьогоднішньому дню відкриває DayModal
        const todayNumber = String(new Date().getDate());
        fireEvent.click(screen.getByText(todayNumber));
        expect(screen.getByText(/Запис за/)).toBeInTheDocument();
    });
});
