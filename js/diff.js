'use strict';

var diff = (function() {
  function escapeHtml(text) {
    return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function splitLines(text) {
    if (text === '') return [''];
    var lines = text.split('\n');
    if (lines[lines.length - 1] === '') {
      lines.pop();
    }
    return lines;
  }

  function myersDiff(oldLines, newLines) {
    var N = oldLines.length;
    var M = newLines.length;
    var max = N + M;
    var v = new Array(2 * max + 2).fill(0);
    var trace = [];

    search:
    for (var d = 0; d <= max; d++) {
      // Snapshot of diagonals -d..d as they stood before this step.
      trace.push(v.slice(max - d, max + d + 1));
      for (var k = -d; k <= d; k += 2) {
        var x = (k === -d || (k !== d && v[max + k - 1] < v[max + k + 1]))
          ? v[max + k + 1]
          : v[max + k - 1] + 1;
        var y = x - k;
        while (x < N && y < M && oldLines[x] === newLines[y]) {
          x++;
          y++;
        }
        v[max + k] = x;
        if (x >= N && y >= M) break search;
      }
    }
    return buildPath(trace, oldLines, newLines);
  }

  function buildPath(trace, oldLines, newLines) {
    var path = [];
    var x = oldLines.length, y = newLines.length;
    for (var d = trace.length - 1; d >= 0; d--) {
      var row = trace[d];
      var k = x - y;
      var prevX = 0, prevY = 0;
      if (d > 0) {
        var prevK = (k === -d || (k !== d && row[d + k - 1] < row[d + k + 1])) ? k + 1 : k - 1;
        prevX = row[d + prevK];
        prevY = prevX - prevK;
      }

      while (x > prevX && y > prevY) {
        x--; y--;
        path.push({ type: 'equal', oldLine: x, newLine: y, value: oldLines[x] });
      }
      if (d > 0) {
        if (x === prevX) {
          y--;
          path.push({ type: 'insert', oldLine: -1, newLine: y, value: newLines[y] });
        } else {
          x--;
          path.push({ type: 'delete', oldLine: x, newLine: -1, value: oldLines[x] });
        }
      }
    }
    return path.reverse();
  }

  function groupIntoHunks(diffPath, contextLines) {
    if (contextLines === undefined) contextLines = 3;

    // Changes whose context would touch or overlap share one hunk.
    var ranges = [];
    for (var i = 0; i < diffPath.length; i++) {
      if (diffPath[i].type === 'equal') continue;
      var start = Math.max(0, i - contextLines);
      var end = Math.min(diffPath.length, i + contextLines + 1);
      var last = ranges[ranges.length - 1];
      if (last && start <= last.end) {
        last.end = end;
      } else {
        ranges.push({ start: start, end: end });
      }
    }

    var hunks = [];
    var oldSeen = 0, newSeen = 0, pos = 0;
    for (var r = 0; r < ranges.length; r++) {
      for (; pos < ranges[r].start; pos++) {
        oldSeen++;
        newSeen++;
      }
      var hunk = { oldStart: oldSeen, newStart: newSeen, oldLines: 0, newLines: 0, lines: [] };
      for (; pos < ranges[r].end; pos++) {
        var item = diffPath[pos];
        hunk.lines.push({ type: item.type === 'equal' ? 'context' : item.type, oldLine: item.oldLine, newLine: item.newLine, value: item.value });
        if (item.oldLine !== -1) { hunk.oldLines++; oldSeen++; }
        if (item.newLine !== -1) { hunk.newLines++; newSeen++; }
      }
      hunks.push(hunk);
    }
    return hunks;
  }

  function computeDiff(oldText, newText, contextLines) {
    var oldLines = splitLines(oldText);
    var newLines = splitLines(newText);
    var path = myersDiff(oldLines, newLines);
    var hunks = groupIntoHunks(path, contextLines);
    return { hunks: hunks, oldLines: oldLines, newLines: newLines };
  }

  function renderHunk(hunk, hunkIndex, acceptCallback, rejectCallback) {
    var html = [];
    html.push('<div class="diff-hunk" data-hunk-index="' + hunkIndex + '">');
    html.push('<div class="diff-hunk-header">');
    html.push('<span class="diff-hunk-num">@@ -' + (hunk.oldStart + 1) + ',' + hunk.oldLines + ' +' + (hunk.newStart + 1) + ',' + hunk.newLines + ' @@</span>');
    html.push('<div class="diff-hunk-actions">');
    html.push('<button type="button" class="btn btn-sm diff-accept" data-hunk-index="' + hunkIndex + '" title="Accept this hunk"><i data-lucide="check"></i>Accept</button>');
    html.push('<button type="button" class="btn btn-sm diff-reject" data-hunk-index="' + hunkIndex + '" title="Reject this hunk"><i data-lucide="x"></i>Reject</button>');
    html.push('</div>');
    html.push('</div>');
    html.push('<div class="diff-hunk-lines">');
    for (var i = 0; i < hunk.lines.length; i++) {
      var line = hunk.lines[i];
      var lineClass = 'diff-line diff-' + line.type;
      var oldNum = line.oldLine !== -1 ? (line.oldLine + 1) : '';
      var newNum = line.newLine !== -1 ? (line.newLine + 1) : '';
      html.push('<div class="' + lineClass + '">');
      html.push('<span class="diff-line-num old">' + (oldNum || '') + '</span>');
      html.push('<span class="diff-line-num new">' + (newNum || '') + '</span>');
      html.push('<span class="diff-line-content">' + escapeHtml(line.value) + '</span>');
      html.push('</div>');
    }
    html.push('</div>');
    html.push('</div>');
    return html.join('');
  }

  function renderDiff(diffResult, acceptCallback, rejectCallback) {
    if (!diffResult.hunks || diffResult.hunks.length === 0) {
      return '<div class="diff-empty">No changes</div>';
    }
    var html = ['<div class="diff-container">'];
    for (var i = 0; i < diffResult.hunks.length; i++) {
      html.push(renderHunk(diffResult.hunks[i], i, acceptCallback, rejectCallback));
    }
    html.push('</div>');
    return html.join('');
  }

  function applyHunks(originalText, diffResult, acceptedHunkIndices) {
    var oldLines = splitLines(originalText);
    var result = [];
    var oldIdx = 0;

    for (var h = 0; h < diffResult.hunks.length; h++) {
      var hunk = diffResult.hunks[h];
      var skip = acceptedHunkIndices.includes(h) ? 'delete' : 'insert';

      while (oldIdx < hunk.oldStart) result.push(oldLines[oldIdx++]);
      for (var i = 0; i < hunk.lines.length; i++) {
        if (hunk.lines[i].type !== skip) result.push(hunk.lines[i].value);
      }
      oldIdx = hunk.oldStart + hunk.oldLines;
    }
    while (oldIdx < oldLines.length) result.push(oldLines[oldIdx++]);

    return result.join('\n') + (originalText.endsWith('\n') ? '\n' : '');
  }

  return {
    computeDiff: computeDiff,
    renderDiff: renderDiff,
    applyHunks: applyHunks
  };
})();