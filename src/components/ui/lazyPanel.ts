import { createElement, useEffect, useState, type ComponentType } from "react";

// Not next/dynamic: it suspends, and React holds a suspended reveal back about 300ms,
// so the list had already moved over before the panel appeared
export function lazyPanel<P extends object>(load: () => Promise<ComponentType<P>>) {
  let loaded: ComponentType<P> | null = null;
  const preload = async () => (loaded ??= await load());

  function Panel(props: P) {
    const [component, setComponent] = useState(() => loaded);
    const [failure, setFailure] = useState<{ error: unknown } | null>(null);

    useEffect(() => {
      if (component) return;
      preload().then(
        (next) => setComponent(() => next),
        (error: unknown) => setFailure({ error })
      );
    }, [component]);

    if (failure) throw failure.error;
    return component ? createElement(component, props) : null;
  }

  return { Panel, preload };
}
