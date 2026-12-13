import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import DayModal from './DayModal';

describe('DayModal', () => {
    it('дозволяє змінити оцінку, нотатку, додати тег та зберегти запис', async () => {
        const onSave = vi.fn().mockResolvedValue({});
        const onClose = vi.fn();
        const onAddTag = vi.fn().mockResolvedValue({ id: 't-new', name: 'Шахи', color: '#5450e4' });

        render(
            <DayModal
                dateKey="2026-12-13"
                displayDate="13.12.2026"
                entry={null}
                tags={[{ id: 't1', name: 'Навчання', color: '#5450e4' }]}
                editable={true}
                onClose={onClose}
                onSave={onSave}
                onAddTag={onAddTag}
            />,
        );

        expect(screen.getByText('Запис за 13.12.2026')).toBeInTheDocument();

        fireEvent.change(screen.getByLabelText(/Оцінка дня/), { target: { value: '90' } });
        fireEvent.change(screen.getByLabelText('Що відбувалося цього дня?'), {
            target: { value: 'Написав юніт-тести' },
        });
        fireEvent.click(screen.getByText('Навчання'));

        fireEvent.change(screen.getByPlaceholderText('Новий тег (напр. Шахи)...'), {
            target: { value: 'Шахи' },
        });
        fireEvent.click(screen.getByText('+ Додати'));

        await waitFor(() => {
            expect(onAddTag).toHaveBeenCalledWith({ name: 'Шахи', color: '#5450e4' });
        });

        fireEvent.click(screen.getByText('Зберегти'));
        await waitFor(() => {
            expect(onSave).toHaveBeenCalledTimes(1);
            expect(onClose).toHaveBeenCalledTimes(1);
        });
    });

    it('показує попередження про блокування для старого пропущеного дня', () => {
        render(
            <DayModal
                dateKey="2026-12-01"
                displayDate="01.12.2026"
                entry={null}
                tags={[]}
                editable={false}
                onClose={vi.fn()}
                onSave={vi.fn()}
                onAddTag={vi.fn()}
            />,
        );

        expect(screen.getByText(/лише сьогоднішній та вчорашній день/i)).toBeInTheDocument();
        expect(screen.queryByText('Зберегти')).not.toBeInTheDocument();
    });
});
