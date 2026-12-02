import { useEffect, useState } from 'react';

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [filter, setFilter] = useState('');
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyIds, setBusyIds] = useState([]);
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    async function loadTasks() {
      setLoading(true);
      setLoadError('');

      try {
        const params = new URLSearchParams();
        if (filter !== '') {
          params.set('done', filter);
        }
        const query = params.toString();
        const url = query ? `/api/tasks?${query}` : '/api/tasks';

        const response = await fetch(url, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });

        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(
            body.errors?.done?.[0] ??
              body.message ??
              `Не удалось загрузить задачи (${response.status})`
          );
        }

        setTasks(body.data);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setLoadError(err.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadTasks();
    return () => controller.abort();
  }, [filter, revision]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ title }),
      });

      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          body.errors?.title?.[0] ??
            body.message ??
            `Ошибка создания задачи (${response.status})`
        );
      }

      setTitle('');
      setRevision(r => r + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(task) {
    setError('');
    setBusyIds(ids => [...ids, task.id]);

    try {
      const response = await fetch('/api/tasks/' + task.id, {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ done: !task.done }),
      });

      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          body.errors?.done?.[0] ??
            body.message ??
            `Ошибка обновления задачи (${response.status})`
        );
      }

      setTasks(items =>
        items.map(item => (item.id === task.id ? body.data : item))
      );
      setRevision(r => r + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyIds(ids => ids.filter(id => id !== task.id));
    }
  }

  async function handleDelete(task) {
    if (!window.confirm(`Удалить задачу «${task.title}»?`)) {
      return;
    }

    setError('');
    setBusyIds(ids => [...ids, task.id]);

    try {
      const response = await fetch('/api/tasks/' + task.id, {
        method: 'DELETE',
        headers: {
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(
          body.message ?? `Ошибка удаления задачи (${response.status})`
        );
      }

      setTasks(items => items.filter(item => item.id !== task.id));
      setRevision(r => r + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyIds(ids => ids.filter(id => id !== task.id));
    }
  }

  return (
    <div style={{ maxWidth: '680px', margin: '30px auto', fontFamily: 'Arial, sans-serif', padding: '0 15px' }}>
      <h1>Список задач</h1>

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        <input
          type="text"
          placeholder="Новая задача..."
          value={title}
          onChange={e => setTitle(e.target.value)}
          disabled={submitting}
          style={{ flex: 1, padding: '8px' }}
        />
        <button type="submit" disabled={submitting} style={{ padding: '8px 16px' }}>
          Добавить
        </button>
      </form>

      <div style={{ marginBottom: '16px' }}>
        <label htmlFor="status-filter" style={{ marginRight: '8px' }}>Фильтр:</label>
        <select
          id="status-filter"
          value={filter}
          onChange={e => setFilter(e.target.value)}
          style={{ padding: '6px' }}
        >
          <option value="">Все</option>
          <option value="0">В работе</option>
          <option value="1">Выполненные</option>
        </select>
      </div>

      {error && (
        <div style={{ color: '#b00020', background: '#fdecea', padding: '10px', borderRadius: '4px', marginBottom: '12px' }}>
          {error}
        </div>
      )}

      {loadError ? (
        <div style={{ color: '#b00020', background: '#fdecea', padding: '12px', borderRadius: '4px' }}>
          <p style={{ margin: '0 0 8px' }}>Ошибка загрузки: {loadError}</p>
          <button type="button" onClick={() => setRevision(r => r + 1)}>
            Повторить загрузку
          </button>
        </div>
      ) : loading ? (
        <p>Загрузка...</p>
      ) : tasks.length === 0 ? (
        <p>Задач пока нет</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {tasks.map(task => {
            const isBusy = busyIds.includes(task.id);
            return (
              <li
                key={task.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '10px',
                  border: '1px solid #ddd',
                  borderRadius: '4px',
                  marginBottom: '8px',
                }}
              >
                <span style={{ textDecoration: task.done ? 'line-through' : 'none' }}>
                  #{task.id} {task.title}
                </span>

                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => handleToggle(task)}
                    disabled={isBusy}
                  >
                    {task.done ? 'Вернуть в работу' : 'Выполнить'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(task)}
                    disabled={isBusy}
                  >
                    Удалить
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
