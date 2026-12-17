import { Component, type ErrorInfo, type ReactNode } from "react";
import { Link } from "react-router-dom";

type Props = { children: ReactNode };
type State = { hasError: boolean; message?: string };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || String(error) };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("UI error boundary:", error, info);
    try {
      (window as unknown as { __lastUiError?: string }).__lastUiError =
        `${error?.message || error}\n${error?.stack || ""}\n${info.componentStack || ""}`;
    } catch {
      /* ignore */
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background px-6">
          <div className="max-w-md text-center space-y-4">
            <h1 className="text-2xl font-bold text-foreground">Something went wrong</h1>
            <p className="text-muted-foreground">
              An unexpected error occurred. Please refresh the page or return home.
            </p>
            {this.state.message ? (
              <p className="text-xs text-left text-destructive/90 break-words font-mono bg-muted/40 p-3 rounded-md">
                {this.state.message}
              </p>
            ) : null}
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                className="px-4 py-2 rounded-md bg-primary text-primary-foreground"
                onClick={() => window.location.reload()}
              >
                Refresh
              </button>
              <Link to="/" className="px-4 py-2 rounded-md border border-border text-foreground">
                Go home
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
