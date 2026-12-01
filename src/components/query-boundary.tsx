import { Component, Suspense, type ReactNode } from "react";
import { QueryErrorResetBoundary } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { getUserErrorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

interface ErrorBoundaryProps {
  onReset: () => void;
  className?: string;
  inline?: boolean;
  children: ReactNode;
}

interface ErrorBoundaryState {
  error: unknown;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return { error };
  }

  private handleReset = () => {
    this.props.onReset();
    this.setState({ error: null });
  };

  render() {
    if (this.state.error !== null) {
      return (
        <div
          role="alert"
          className={cn(
            "flex flex-wrap items-center justify-between gap-2.5 text-xs",
            !this.props.inline &&
              "rounded-2xl border bg-card px-4 py-3 backdrop-blur-xl",
            this.props.className,
          )}
        >
          <span className="text-destructive">
            {getUserErrorMessage(this.state.error)}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={this.handleReset}
          >
            Retry
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}

export interface QueryBoundaryProps {
  fallback: ReactNode;
  inline?: boolean;
  className?: string;
  children: ReactNode;
}

export function QueryBoundary({
  fallback,
  inline,
  className,
  children,
}: QueryBoundaryProps) {
  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <ErrorBoundary onReset={reset} inline={inline} className={className}>
          <Suspense fallback={fallback}>{children}</Suspense>
        </ErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}
