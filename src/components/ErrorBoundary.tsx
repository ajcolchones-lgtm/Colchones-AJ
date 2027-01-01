import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Kept minimal to avoid leaking sensitive stack traces to end users
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="error-fallback" role="alert">
          <div className="error-fallback-card">
            <AlertTriangle size={36} aria-hidden="true" />
            <h1>Algo salió mal</h1>
            <p>
              Ocurrió un inconveniente inesperado al mostrar la página. Puedes recargarla para
              continuar navegando.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              <RefreshCw size={16} />
              Recargar página
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}
