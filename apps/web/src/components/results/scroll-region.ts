/** Give keyboard users a tab stop only while the content needs scrolling. */
export function observeOverflow(element: HTMLElement | null) {
  if (!element) return;

  const measure = () => {
    if (element.scrollWidth > element.clientWidth || element.scrollHeight > element.clientHeight) {
      element.tabIndex = 0;
    } else {
      element.removeAttribute("tabindex");
    }
  };
  measure();
  if (typeof ResizeObserver === "undefined") return;
  const observer = new ResizeObserver(measure);
  observer.observe(element);
  if (element.firstElementChild) observer.observe(element.firstElementChild);
  return () => observer.disconnect();
}
