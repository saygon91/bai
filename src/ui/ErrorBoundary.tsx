import { Component, type ReactNode } from 'react';
import { createStore } from '../platform/storage';

/** Последняя защита от белого экрана: при ошибке отрисовки — предложить начать заново. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="start">
        <h1 className="display">Буран</h1>
        <p className="lead">Что-то пошло не так, и игра не смогла продолжить. Сохранение, похоже, повреждено.</p>
        <button
          type="button"
          className="btn primary wide"
          onClick={async () => {
            await createStore().clear();
            location.reload();
          }}
        >
          Начать заново
        </button>
      </main>
    );
  }
}
