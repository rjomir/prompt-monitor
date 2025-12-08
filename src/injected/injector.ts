export function injectScript(src: string) {
  const __script__ = document.createElement('script');
  __script__.src = src;
  __script__.type = 'text/javascript';
  __script__.async = false;
  (document.head || document.documentElement).appendChild(__script__);
  __script__.onload = () => __script__.remove();
}
