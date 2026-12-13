import Sidebar from '../Sidebar/Sidebar';
import Calendar from '../Calendar/Calendar';
import styles from './HomePage.module.css';

export default function HomePage({
    isLoggedIn = true,
    isAdmin = false,
    onLogout,
    entries,
    tags,
    streak,
    onSaveEntry,
    onAddTag,
}) {
    return (
        <div className={styles.pageLayout}>
            <Sidebar
                isLoggedIn={isLoggedIn}
                isAdmin={isAdmin}
                onLogout={onLogout}
            />

            <main className={styles.contentWrapper}>
                <Calendar
                    entries={entries}
                    tags={tags}
                    streak={streak}
                    onSaveEntry={onSaveEntry}
                    onAddTag={onAddTag}
                />
            </main>
        </div>
    );
}
