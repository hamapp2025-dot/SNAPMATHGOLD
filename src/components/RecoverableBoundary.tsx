import React, { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = {
  children: ReactNode;
  /** Shown instead of the children after they failed. Defaults to nothing. */
  fallback?: ReactNode;
  /** Name used in the dev log so the failing piece is easy to find. */
  name: string;
};
type State = { failed: boolean };

/**
 * Contains a failure to one piece of the screen (for example a teacher video)
 * so it can never replace the whole app with the full-screen error page. The
 * piece is swapped for its fallback and the student can keep going.
 */
export default class RecoverableBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (__DEV__) console.warn(`[${this.props.name}] recovered from`, error, info?.componentStack);
  }

  render() {
    if (this.state.failed) return this.props.fallback ?? null;
    return this.props.children;
  }
}
