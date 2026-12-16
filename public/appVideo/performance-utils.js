(function () {
  function findVisiblePage(count, getBottom, viewportCenter) {
    if (count <= 0) return 0;
    let low = 0;
    let high = count - 1;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (getBottom(middle) <= viewportCenter) low = middle + 1;
      else high = middle;
    }
    return low;
  }

  window.AppVideoPerformance = { findVisiblePage };
})();
