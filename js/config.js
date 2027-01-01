'use strict';

  var LEVELS = [
    { name: 'Mildly Junior', temp: 0.3 },
    { name: 'Overthinking Dev', temp: 0.5 },
    { name: 'Maximum Spaghetti', temp: 0.7 }
  ];
  var LANG_NAMES = {
    auto: 'Auto-Detect', python: 'Python', javascript: 'JavaScript', typescript: 'TypeScript', html: 'HTML', java: 'Java', cpp: 'C++', csharp: 'C#', go: 'Go',
    c: 'C', rust: 'Rust', php: 'PHP', ruby: 'Ruby', kotlin: 'Kotlin', swift: 'Swift', dart: 'Dart', scala: 'Scala', lua: 'Lua', r: 'R', perl: 'Perl', bash: 'Bash / Shell', sql: 'SQL', css: 'CSS', powershell: 'PowerShell'
  };
  var MORE_LANGS = ['c', 'rust', 'php', 'ruby', 'kotlin', 'swift', 'dart', 'scala', 'lua', 'r', 'perl', 'bash', 'sql', 'css', 'powershell'];
  var EXT = { python: 'py', javascript: 'js', typescript: 'ts', html: 'html', java: 'java', cpp: 'cpp', csharp: 'cs', go: 'go', c: 'c', rust: 'rs', php: 'php', ruby: 'rb', kotlin: 'kt', swift: 'swift', dart: 'dart', scala: 'scala', lua: 'lua', r: 'r', perl: 'pl', bash: 'sh', sql: 'sql', css: 'css', powershell: 'ps1' };

  var DEFAULT_MODELS = {
    gemini: 'gemini-3.5-flash-lite',
    nvidia: 'nvidia/nemotron-3.5-lightning-30b-a3b',
    openai: 'gpt-4o',
    anthropic: 'claude-3-5-sonnet-20241022',
    deepseek: 'deepseek-chat',
    groq: 'llama-3.3-70b-versatile',
    mistral: 'mistral-large-latest',
    other: 'gpt-4o'
  };

  var getProvider = function() {
    var p = store.get(LS.provider, 'gemini').trim();
    if (!PROVIDERS[p]) {
      return 'gemini';
    }
    return p;
  };

  var getModel = function() {
    var prov = getProvider();
    var m = store.get(LS.model, '').trim();
    if (prov === 'nvidia' && m === 'meta/llama-3.1-405b-instruct') {
      return DEFAULT_MODELS.nvidia;
    }
    if (m === '') {
      return DEFAULT_MODELS[prov] || 'gemini-3.5-flash-lite';
    }
    return m;
  };

  var SAMPLES = {
    python: "from typing import List, Dict\n\ndef summarize_active_users(users: List[Dict[str, object]]) -> List[str]:\n    active_sorted = sorted(\n        (u for u in users if u.get(\"active\") and isinstance(u.get(\"score\"), (int, float))),\n        key=lambda u: u[\"score\"],\n        reverse=True,\n    )\n    return [f\"{u['name']} ({u['score']})\" for u in active_sorted]\n",
    javascript: "function calculateQualifiedRevenue(orders, minAmount = 50) {\n  return orders\n    .filter((order) => order.active && order.amount >= minAmount)\n    .map((order) => order.amount * 1.08)\n    .reduce((sum, val) => sum + val, 0);\n}\n",
    typescript: "export function getUrgentTaskTitles(tasks, threshold = 3) {\n  return tasks\n    .filter((task) => !task.completed && task.priority >= threshold)\n    .sort((a, b) => b.priority - a.priority)\n    .map((task) => task.title.trim());\n}\n",
    java: "import java.util.List;\nimport java.util.stream.Collectors;\n\npublic class MetricsFilter {\n    public static List<Double> normalizePositiveReadings(List<Double> readings) {\n        double max = readings.stream().mapToDouble(Double::doubleValue).max().orElse(1.0);\n        return readings.stream()\n                .filter(v -> v != null && v > 0)\n                .map(v -> v / max)\n                .collect(Collectors.toList());\n    }\n}\n",
    cpp: "#include <vector>\n#include <numeric>\n#include <algorithm>\n\ndouble computeValidAverage(const std::vector<double>& samples) {\n    std::vector<double> valid;\n    std::copy_if(samples.begin(), samples.end(), std::back_inserter(valid),\n                 [](double v) { return v >= 0.0; });\n    if (valid.empty()) return 0.0;\n    return std::accumulate(valid.begin(), valid.end(), 0.0) / valid.size();\n}\n",
    csharp: "using System.Collections.Generic;\nusing System.Linq;\n\npublic static class InventoryHelper {\n    public static List<string> GetRestockSkus(IEnumerable<(string Sku, int Stock, bool Active)> items, int limit) {\n        return items\n            .Where(i => i.Active && i.Stock < limit)\n            .OrderBy(i => i.Stock)\n            .Select(i => i.Sku)\n            .ToList();\n    }\n}\n",
    go: "package main\n\nfunc FilterEvenDoubled(nums []int) []int {\n\tresult := make([]int, 0, len(nums))\n\tfor _, n := range nums {\n\t\tif n%2 == 0 {\n\t\t\tresult = append(result, n*2)\n\t\t}\n\t}\n\treturn result\n}\n",
    html: "<section class=\"status-card\" aria-label=\"Deployment Summary\">\n  <header class=\"card-header\">\n    <h2>Production Build</h2>\n    <span class=\"badge-ok\">Healthy</span>\n  </header>\n  <p class=\"card-meta\">All 42 integration checks passed in 1.8s.</p>\n</section>\n"
  };

  var COMMENT_LEVELS = [
    { label: 'No comments', rule: 'NO COMMENTS. Do not add any comments or explanations to the code.' },
    { label: 'Slight explanation', rule: 'SLIGHT EXPLANATION. Add a few (1-3) very brief comments in the code for only the most complex parts.' },
    { label: 'Well described', rule: 'WELL DESCRIBED. Add helpful comments explaining the logic throughout the code.' },
    { label: 'Super explanatory', rule: 'SUPER EXPLANATORY. Add verbose, detailed comments explaining every step of the logic, as if for a beginner.' }
  ];
  var levelVal = parseInt(store.get(LS.lvl, '0'), 10);
  if (isNaN(levelVal)) {
    levelVal = 0;
  }
  var level = Math.min(2, Math.max(0, levelVal));

  var commentIntVal = parseInt(store.get(LS.commentInt, '0'), 10);
  if (isNaN(commentIntVal)) {
    commentIntVal = 0;
  }
  var commentIntensity = Math.min(3, Math.max(0, commentIntVal));
  var busy = false;
  var lastOutput = '';
  var lastSource = '';
  var lastLang = 'javascript';
  var timerId = null;
