import React from 'react';
import { getErrorMessage } from '../utils/errors';
import { ErrorState } from './ErrorState';

interface ErrorBoundaryProps {
  readonly children: React.ReactNode;
}

interface ErrorBoundaryState {
  readonly hasError: boolean;
  readonly message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: getErrorMessage(error, 'An unexpected rendering error occurred.'),
    };
  }

  private readonly handleReset = (): void => {
    this.setState({ hasError: false, message: '' });
  };

  public override render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <ErrorState
          title="Application Error"
          message={this.state.message}
          onRetry={this.handleReset}
          retryLabel="Reload View"
        />
      );
    }

    return this.props.children;
  }
}
