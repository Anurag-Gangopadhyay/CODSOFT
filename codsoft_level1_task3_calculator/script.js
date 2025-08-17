
(() => {
  const screen = document.getElementById('screen');
  const historyEl = document.getElementById('history');
  const liveEl = document.getElementById('live');
  const keys = document.querySelectorAll('button.key');
  const copyBtn = document.getElementById('copy');
  const themeToggle = document.getElementById('theme-toggle');

  let expr = '';
  let lastAnswer = null;

  function updateScreen(forceVal){
    screen.value = forceVal ?? (expr || '0');
  }

  function toast(msg){
    liveEl.textContent = msg;
  }

  function insert(token){
    if(token === '='){ return evaluate(); }
    if(token === 'AC'){ expr = ''; historyEl.textContent = ''; updateScreen('0'); return; }
    if(token === 'DEL'){ expr = expr.slice(0, -1); updateScreen(); return; }

    if(expr === '0' && /[0-9]/.test(token)) expr = '';

    const last = expr.slice(-1);
    if(/[+\-*/.%]/.test(token) && /[+\-*/.%]/.test(last)){
      if(!(token === '-' && (last === '(' || expr === ''))){
        expr = expr.slice(0, -1) + token;
        updateScreen();
        return;
      }
    }

    if(token === '(' && /[0-9)%]$/.test(expr)) expr += '*';

    expr += token;
    updateScreen();
  }

  function formatNumber(n){
    if(!isFinite(n)) return 'Error';
    const abs = Math.abs(n);
    if(abs !== 0 && (abs < 1e-6 || abs >= 1e12)) return n.toExponential(8);
    return Number(n.toPrecision(12)).toString();
  }

  function percentToFactor(expression){
    return expression.replace(/(\d+(?:\.\d+)?)%/g, '($1*0.01)');
  }

  function safeEval(expression){
    const allowed = /^[0-9+\-*/().%\s]*$/;
    if(!allowed.test(expression)) throw new Error('Invalid input');
    const sanitized = percentToFactor(expression);
    const open = (sanitized.match(/\(/g)||[]).length;
    const close = (sanitized.match(/\)/g)||[]).length;
    if(close > open) throw new Error('Unbalanced');
    let balanced = sanitized + ')'.repeat(open - close);
    const value = Function("'use strict'; return (" + balanced + ")")();
    if(typeof value !== 'number' || Number.isNaN(value)) throw new Error('NaN');
    return value;
  }

  function evaluate(){
    if(!expr) return;
    try{
      const value = safeEval(expr);
      const result = formatNumber(value);
      historyEl.textContent = expr + ' =';
      lastAnswer = result;
      expr = String(result);
      updateScreen();
      toast('Result copied to display');
    }catch(e){
      historyEl.textContent = expr + ' =';
      expr = '';
      updateScreen('Error');
      toast('Error in expression');
      setTimeout(() => updateScreen('0'), 800);
    }
  }

  keys.forEach(btn => btn.addEventListener('click', e => {
    const val = e.currentTarget.getAttribute('data-key');
    insert(val);
  }));

  window.addEventListener('keydown', (e) => {
    const { key } = e;
    if(/^[0-9]$/.test(key)) return insert(key);
    if(['+','-','*','/','(',')','%','.'].includes(key)) return insert(key);
    if(key === 'Enter' || key === '='){ e.preventDefault(); return insert('='); }
    if(key === 'Backspace') return insert('DEL');
    if(key === 'Escape') return insert('AC');
  });

  copyBtn.addEventListener('click', async () => {
    const text = screen.value;
    try{ await navigator.clipboard.writeText(text); toast('Copied to clipboard'); }
    catch{ toast('Press Ctrl+C to copy'); }
  });

  let high = false;
  themeToggle.addEventListener('click', () => {
    high = !high;
    document.documentElement.style.setProperty('--panel', high ? 'rgba(255,255,255,0.14)' : 'rgba(255,255,255,0.06)');
    document.documentElement.style.setProperty('--border', high ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.12)');
    themeToggle.setAttribute('aria-pressed', String(high));
  });

  updateScreen('0');
})();

