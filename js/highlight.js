'use strict';

  var KW = {
    py: 'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield self print end unless until elsif do then puts require module nil begin rescue ensure fi done esac echo local export function param foreach',
    c: 'abstract async await bool boolean break byte case catch char class const continue default defer delete do double else enum export extends false final finally float fn for func function go goto if implements import in instanceof int interface let long map namespace new nil null of override package private protected public range readonly return select short signed static string struct super switch template this throw throws true try type typedef typeof undefined union unsigned using var virtual void volatile while yield fun val mut pub impl trait use mod match loop where dyn crate object when is as lateinit open sealed data init with mixin late required echo elseif array isset unset list abstract def lazy given extension protocol guard defer',
    dash: 'select from where group by order having join left right inner outer on as and or not null insert into values update set delete create table index drop alter add primary key foreign references distinct limit offset union all case when then else end like in is between exists local function if elseif for do while repeat until return nil true false break'
  };
  var KWSET = { py: new Set(KW.py.split(' ')), c: new Set(KW.c.split(' ')), dash: new Set(KW.dash.split(' ')) };
  var HASH_LANGS = new Set(['python', 'ruby', 'bash', 'perl', 'r', 'powershell']);
  var DASH_LANGS = new Set(['sql', 'lua']);
  var RE_C = /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)/g;
  var RE_PY = /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)/g;
  var RE_DASH = /(--[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:''|\\.|[^'\\\n])*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)/g;
  var RE_HTML = /(<!--[\s\S]*?-->)|(<![A-Za-z][^>]*>)|(<\/?[A-Za-z](?:"[^"]*"|'[^']*'|[^>"'])*>)/g;
  var RE_ATTR = /([\w:@.-]+)(?:(=)("[^"]*"|'[^']*'|[^\s"']+))?/g;

  var highlightHTML = function(code) {
    var out = '';
    var last = 0;
    var m;
    RE_HTML.lastIndex = 0;
    while (true) {
      m = RE_HTML.exec(code);
      if (m === null) {
        break;
      }
      out += esc(code.slice(last, m.index));
      last = RE_HTML.lastIndex;
      if (m[1] !== undefined) {
        out += '<span class="tk-c">' + esc(m[0]) + '</span>';
        continue;
      }
      if (m[2] !== undefined) {
        out += '<span class="tk-n">' + esc(m[0]) + '</span>';
        continue;
      }
      var t = /^(<\/?)([\w:-]+)([\s\S]*?)(\/?>)$/.exec(m[0]);
      if (!t) {
        out += esc(m[0]);
        continue;
      }
      var attrs = esc(t[3]).replace(RE_ATTR, function(s, name, eq, val) {
        var retStr = '<span class="tk-f">' + name + '</span>';
        if (eq) {
          retStr += '=<span class="tk-s">' + val + '</span>';
        }
        return retStr;
      });
      out += esc(t[1]) + '<span class="tk-k">' + t[2] + '</span>' + attrs + esc(t[4]);
    }
    return out + esc(code.slice(last));
  };

  var highlight = function(code, lang) {
    var isHtml = (lang === 'html');
    if (isHtml === true) {
      return highlightHTML(code);
    }
    var isHash = HASH_LANGS.has(lang);
    var isDash = DASH_LANGS.has(lang);
    var fam = isHash ? 'py' : (isDash ? 'dash' : 'c');
    var re = (fam === 'py') ? RE_PY : ((fam === 'dash') ? RE_DASH : RE_C);
    var kws = KWSET[fam];
    var ci = (fam === 'dash');
    re.lastIndex = 0;
    var out = '';
    var last = 0;
    var m;
    while (true) {
      m = re.exec(code);
      if (m === null) {
        break;
      }
      out += esc(code.slice(last, m.index));
      last = re.lastIndex;
      var t = esc(m[0]);
      if (m[1] !== undefined) {
        out += '<span class="tk-c">' + t + '</span>';
      } else if (m[2] !== undefined) {
        out += '<span class="tk-s">' + t + '</span>';
      } else if (m[3] !== undefined) {
        out += '<span class="tk-n">' + t + '</span>';
      } else {
        var wordToCheck = ci ? m[0].toLowerCase() : m[0];
        var hasKw = kws.has(wordToCheck);
        if (hasKw === true) {
          out += '<span class="tk-k">' + t + '</span>';
        } else if (code[last] === '(') {
          out += '<span class="tk-f">' + t + '</span>';
        } else {
          out += t;
        }
      }
    }
    return out + esc(code.slice(last));
  };

  var detectLang = function(code) {
    var trimmed = code.trim();
    if (trimmed === '') {
      return 'javascript';
    }
    var reHtml = /^\s*(<!doctype html|<html[\s>]|<head[\s>]|<body[\s>]|<(div|section|main|header|nav|form|table|ul|ol|p|h[1-6]|span|img|script|style|link|meta|button)[\s>\/])/i;
    if (reHtml.test(code)) {
      return 'html';
    }
    var rePhp = /^\s*<\?php/;
    if (rePhp.test(code)) {
      return 'php';
    }
    var reBash = /^#!.*\b(ba)?sh\b/;
    if (reBash.test(code)) {
      return 'bash';
    }
    var reSql = /^\s*select\s[\s\S]+\sfrom\s/i;
    if (reSql.test(code)) {
      var hasSemi = /[{};]\s*$/m.test(code);
      if (hasSemi === false) {
        return 'sql';
      }
    }
    var reRubyDef = /^\s*def [^\n]*[^:\s]\s*$/m;
    var reRubyEnd = /^\s*end\s*$/m;
    if (reRubyDef.test(code) && reRubyEnd.test(code)) {
      return 'ruby';
    }
    var rePy = /^\s*(def |from \w[\w.]* import |import \w+\s*$|elif |class \w+(\(.*\))?:)/m;
    if (rePy.test(code)) {
      var hasSemiPy = /;\s*$/m.test(code);
      if (hasSemiPy === false) {
        return 'python';
      }
    }
    var reRust = /\bfn \w+\s*(<.*>)?\(|\blet mut\b|println!\(/;
    if (reRust.test(code)) {
      return 'rust';
    }
    var reKotlin = /\bfun \w+\(|\bval \w+\s*[:=]/
    if (reKotlin.test(code)) {
      var hasFunc = /\bfunc\b/.test(code);
      if (hasFunc === false) {
        return 'kotlin';
      }
    }
    var reGo = /\bpackage main\b|\bfunc \w+\(|:=/;
    if (reGo.test(code)) {
      return 'go';
    }
    var reCpp = /#include\s*[<"]|std::|\bcout\s*<</;
    if (reCpp.test(code)) {
      return 'cpp';
    }
    var reCsharp = /\busing System|Console\.Write|\bnamespace \w+/;
    if (reCsharp.test(code)) {
      return 'csharp';
    }
    var reJava = /public\s+static\s+void\s+main|System\.out\.print|\bpublic\s+class\b/;
    if (reJava.test(code)) {
      return 'java';
    }
    var reTs = /:\s*(string|number|boolean|any|void)\b|\binterface \w+|\btype \w+\s*=/;
    if (reTs.test(code)) {
      return 'typescript';
    }
    return 'javascript';
  };
