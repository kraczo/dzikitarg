import React from 'react';

export default class AppErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error('Page render failed', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="page-notice" role="alert">
      <h1>Nie udało się wyświetlić strony</h1>
      <p>Spróbuj odświeżyć stronę. Jeśli problem wróci, możesz przejść na stronę główną.</p>
      <div className="flex gap-3 flex-wrap justify-center">
        <button className="story-action" onClick={() => window.location.reload()}>Odśwież stronę</button>
        <a className="story-action" href="/">Strona główna</a>
      </div>
    </main>;
  }
}
