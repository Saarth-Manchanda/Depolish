'use strict';

  var tileGrid = $('tileGrid');
  var gridCols = 0;
  var gridRows = 0;
  var gridTiles = [];
  var activeIndices = new Set();

  var buildLandingGrid = function() {
    if (!tileGrid) {
      return;
    }
    var tileSize = 32;
    var cols = Math.ceil(window.innerWidth / tileSize) + 1;
    var rows = Math.ceil(window.innerHeight / tileSize) + 1;
    var checkEqual = (cols === gridCols && rows === gridRows && gridTiles.length);
    if (checkEqual === true) {
      return;
    }

    gridCols = cols;
    gridRows = rows;
    tileGrid.style.gridTemplateColumns = 'repeat(' + cols + ', ' + tileSize + 'px)';
    tileGrid.style.gridTemplateRows = 'repeat(' + rows + ', ' + tileSize + 'px)';

    var total = cols * rows;
    var frag = document.createDocumentFragment();
    gridTiles = new Array(total);
    var i = 0;
    while (i < total) {
      var cell = document.createElement('div');
      cell.className = 'grid-tile';
      gridTiles[i] = cell;
      frag.appendChild(cell);
      i = i + 1;
    }
    tileGrid.innerHTML = '';
    tileGrid.appendChild(frag);
    activeIndices.clear();
  };

  var clearLandingGridHover = function() {
    var arr = Array.from(activeIndices);
    var j = 0;
    while (j < arr.length) {
      var idx = arr[j];
      var el = gridTiles[idx];
      if (el) {
        el.classList.remove('tile-active', 'tile-near');
      }
      j = j + 1;
    }
    activeIndices.clear();
  };

  var handleLandingPointerMove = function(clientX, clientY) {
    var isLanding = document.body.classList.contains('landing-mode');
    if (isLanding === false) {
      return;
    }
    if (gridCols === 0 || gridRows === 0) {
      return;
    }
    var tileSize = 32;
    var cx = Math.floor(clientX / tileSize);
    var cy = Math.floor(clientY / tileSize);

    var nextActive = new Set();
    var radius = 3;

    var dy = -radius;
    while (dy <= radius) {
      var dx = -radius;
      while (dx <= radius) {
        var nx = cx + dx;
        var ny = cy + dy;
        var cond1 = (nx >= 0 && nx < gridCols && ny >= 0 && ny < gridRows);
        if (cond1 === true) {
          var dist = Math.hypot(dx, dy);
          if (dist <= radius) {
            var idx = ny * gridCols + nx;
            var el = gridTiles[idx];
            if (el) {
              if (dist <= 1.0) {
                nextActive.add(idx);
                el.classList.add('tile-active');
                el.classList.remove('tile-near');
              } else if (dist <= 2.4) {
                var modCheck = (nx * 37 + ny * 17) % 5;
                if (modCheck !== 0) {
                  nextActive.add(idx);
                  el.classList.add('tile-near');
                  el.classList.remove('tile-active');
                }
              }
            }
          }
        }
        dx = dx + 1;
      }
      dy = dy + 1;
    }

    var oldArr = Array.from(activeIndices);
    var k = 0;
    while (k < oldArr.length) {
      var oldIdx = oldArr[k];
      if (nextActive.has(oldIdx) === false) {
        var oldEl = gridTiles[oldIdx];
        if (oldEl) {
          oldEl.classList.remove('tile-active', 'tile-near');
        }
      }
      k = k + 1;
    }
    activeIndices = nextActive;
  };

  window.addEventListener('mousemove', function(e) {
    handleLandingPointerMove(e.clientX, e.clientY);
  }, { passive: true });
  window.addEventListener('mouseleave', clearLandingGridHover);
  window.addEventListener('resize', function() {
    var isLand = document.body.classList.contains('landing-mode');
    if (isLand === true) {
      buildLandingGrid();
    }
  });
