import { lazy, type ComponentType } from "react";

type PageModule = { default: ComponentType };

/**
 * A lazy page that can be loaded before React first renders. Once preloaded it renders
 * synchronously, so the prerendered HTML is replaced by the page and not by a spinner.
 */
export function preloadablePage(load: () => Promise<PageModule>) {
  let Loaded: ComponentType | null = null;
  const Lazy = lazy(load);
  const Page = () => (Loaded ? <Loaded /> : <Lazy />);
  const preload = async () => {
    Loaded = (await load()).default;
  };
  return { Page, preload };
}
