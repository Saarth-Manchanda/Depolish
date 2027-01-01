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
    var v = new Array(2 * max + 1);
    var trace = [];

    for (var d = 0; d <= max; d++) {
      var row = new Array(2 * max + 1);
      for (var k = -d; k <= d; k += 2) {
        var x, y;
        if (k === -d || (k !== d && v[max + k - 1] < v[max + k + 1])) {
          x = v[max + k + 1];
        } else {
          x = v[max + k - 1] + 1;
        }
        y = x - k;
        while (x < N && y < M && oldLines[x] === newLines[y]) {
          x++;
          y++;
        }
        row[max + k] = x;
        if (x >= N && y >= M) {
          trace.push(row);
          return buildPath(trace, oldLines, newLines, N, M);
        }
      }
      trace.push(row);
      v = row;
    }
    return buildPath(trace, oldLines, newLines, N, M);
  }

  function buildPath(trace, oldLines, newLines, N, M) {
    var path = [];
    var x = N, y = M;
    var max = N + M;
    for (var d = trace.length - 1; d >= 0; d--) {
      var row = trace[d];
      var k = x - y;
      var prevK = (k === -d || (k !== d && row[max + k - 1] < row[max + k + 1])) ? k + 1 : k - 1;
      var prevX = row[max + prevK];
      var prevY = prevX - prevK;

      while (x > prevX && y > prevY) {
        path.unshift({ type: 'equal', oldLine: x - 1, newLine: y - 1, value: oldLines[x - 1] });
        x--; y--;
      }
      if (d > 0) {
        if (x > prevX) {
          path.unshift({ type: 'delete', oldLine: x - 1, newLine: -1, value: oldLines[x - 1] });
          x--;
        } else if (y > prevY) {
          path.unshift({ type: 'insert', oldLine: -1, newLine: y - 1, value: newLines[y - 1] });
          y--;
        }
      }
    }
    return path;
  }

  function groupIntoHunks(diffPath, contextLines) {
    if (contextLines === undefined) contextLines = 3;
    var hunks = [];
    var currentHunk = null;
    var lastChangeIndex = -1;

    for (var i = 0; i < diffPath.length; i++) {
      var item = diffPath[i];
      var isChange = item.type !== 'equal';

      if (isChange) {
        if (!currentHunk) {
          var start = Math.max(0, i - contextLines);
          currentHunk = {
            oldStart: diffPath[start].oldLine !== -1 ? diffPath[start].oldLine : (diffPath[start + 1] && diffPath[start + 1].oldLine !== -1 ? diffPath[start + 1].oldLine : 0),
            newStart: diffPath[start].newLine !== -1 ? diffPath[start].newLine : (diffPath[start + 1] && diffPath[start + 1].newLine !== -1 ? diffPath[start + 1].newLine : 0),
            oldLines: 0,
            newLines: 0,
            lines: []
          };
          for (var j = start; j < i; j++) {
            currentHunk.lines.push({ type: 'context', oldLine: diffPath[j].oldLine, newLine: diffPath[j].newLine, value: diffPath[j].value });
            if (diffPath[j].oldLine !== -1) currentHunk.oldLines++;
            if (diffPath[j].newLine !== -1) currentHunk.newLines++;
          }
        }
        currentHunk.lines.push({ type: item.type, oldLine: item.oldLine, newLine: item.newLine, value: item.value });
        if (item.oldLine !== -1) currentHunk.oldLines++;
        if (item.newLine !== -1) currentHunk.newLines++;
        lastChangeIndex = i;
      } else if (currentHunk) {
        var remainingContext = 0;
        for (var k = i; k < diffPath.length && remainingContext < contextLines; k++) {
          if (diffPath[k].type !== 'equal') break;
          remainingContext++;
        }
        if (remainingContext === contextLines || i === diffPath.length - 1) {
          for (var j = i; j < i + remainingContext && j < diffPath.length; j++) {
            currentHunk.lines.push({ type: 'context', oldLine: diffPath[j].oldLine, newLine: diffPath[j].newLine, value: diffPath[j].value });
            if (diffPath[j].oldLine !== -1) currentHunk.oldLines++;
            if (diffPath[j].newLine !== -1) currentHunk.newLines++;
          }
          hunks.push(currentHunk);
          currentHunk = null;
        } else {
          currentHunk.lines.push({ type: 'context', oldLine: item.oldLine, newLine: item.newLine, value: item.value });
          if (item.oldLine !== -1) currentHunk.oldLines++;
          if (item.newLine !== -1) currentHunk.newLines++;
        }
      }
    }

    if (currentHunk) {
      hunks.push(currentHunk);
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
    html.push('<button type="button" class="btn btn-sm diff-accept" data-hunk-index="' + hunkIndex + '" title="Accept this hunk"><i data-lucide="check"></i></button>');
    html.push('<button type="button" class="btn btn-sm diff-reject" data-hunk-index="' + hunkIndex + '" title="Reject this hunk"><i data-lucide="x"></i></button>');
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
    var newLines = [];
    var oldLineIdx = 0;

    for (var h = 0; h < diffResult.hunks.length; h++) {
      var hunk = diffResult.hunks[h];
      var isAccepted = acceptedHunkIndices.includes(h);

      while (oldLineIdx < hunk.oldStart) {
        if (oldLineIdx < oldLines.length) {
          newLines.push(oldLines[oldLineIdx]);
        }
        oldLineIdx++;
      }

      if (isAccepted) {
        for (var i = 0; i < hunk.lines.length; i++) {
          var line = hunk.lines[i];
          if (line.type === 'insert' || line.type === 'context') {
            newLines.push(line.value);
          }
        }
        oldLineIdx = hunk.oldStart + hunk.oldLines;
      } else {
        for (var i = 0; i < hunk.lines.length; i++) {
          var line = hunk.lines[i];
          if (line.type === 'delete' || line.type === 'context') {
            if (line.type === 'context' && line.oldLine !== -1) {
              newLines.push(line.value);
            }
          }
        }
        oldLineIdx = hunk.oldStart + hunk.oldLines;
      }
    }

    while (oldLineIdx < oldLines.length) {
      newLines.push(oldLines[oldLineIdx]);
      oldLineIdx++;
    }

    return newLines.join('\n') + (originalText.endsWith('\n') ? '\n' : '');
  }

  return {
    computeDiff: computeDiff,
    renderDiff: renderDiff,
    applyHunks: applyHunks
  };
})();