

/**
 * Get the slice of `seq` centered on `index` with `ws` elements on each side.
 * @param index: zero-based index of the center char in `seq`.
 */
function getSequenceAround(seq, index, ws) {
    return seq.slice(Math.max(index - ws, 0), index + ws + 1);
}

/**
 * Clamp a character index so that a complete window of `windowSize` chars fits around it,
 * i.e. so that it corresponds to a dot of the plot.
 * The window around `index` covers [index - (windowSize-1-floor(windowSize/2)), index + floor(windowSize/2)].
 * If the sequence is shorter than the window, only keep the index inside the sequence.
 * @param index: zero-based index of a char in the sequence.
 * @param seqLength: length of the sequence.
 * @param windowSize: size of the sliding window.
 */
function clampToWindowCenter(index, seqLength, windowSize) {
    windowSize = parseInt(windowSize) || 1;
    let right = ~~ (windowSize / 2);
    let left = windowSize - 1 - right;
    let min = left, max = seqLength - 1 - right;
    if (max < min) {  // no complete window
        min = 0;
        max = Math.max(seqLength - 1, 0);
    }
    return Math.min(Math.max(index, min), max);
}

/**
 * Return the position `(x,y)` of the top left corner of a rectangle of
 * this `size`, so that it represents the current zooming view
 * while always remaining entirely inside the canvas.
 */
function viewRectangleCoordinates(i, j, L, canvasSize, windowSize, zoomLevel) {
    let size = canvasSize / zoomLevel;
    let hSize = size / 2;
    // Transform to pixel coordinates
    let scale = (index) => ((canvasSize / (L - windowSize + 1)) * index);
    let x = scale(i) - hSize;
    let y = scale(j) - hSize;
    // Top and left borders must not go beyond the canvas borders
    x = Math.max(x, 0);
    y = Math.max(y, 0);
    // Bottom and right borders must not go beyond the canvas borders
    x = ~~ Math.min(x, canvasSize - size);
    y = ~~ Math.min(y, canvasSize - size);
    return {
        x, y, size
    };
}

/**
 * Get the (x,y) pixel coordinates of a mouse event in the canvas, relative to the canvas.
 * @param event
 */
function getCanvasMouseCoordinates(event) {
    let canvas = event.target;
    let dims = canvas.getBoundingClientRect();
    let x = event.pageX - dims.left,
        y = event.pageY - dims.top;
    return {x, y};
}



export {
    getSequenceAround,
    clampToWindowCenter,
    viewRectangleCoordinates,
    getCanvasMouseCoordinates,
};
