import { Component, type ReactNode } from 'react';

/** The still that sits under every scene. It stays when 3D is unavailable, turned off, or fails. */
export function WebGLFallback({ name, alt, eager }: { name: string; alt: string; eager?: boolean }) {
  return (
    <img className="scene-still" src={`/images/concepts/${name}.webp`} srcSet={`/images/concepts/${name}-900.webp 900w, /images/concepts/${name}.webp 1920w`} sizes="100vw"
      alt={alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" />
  );
}

export class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}
