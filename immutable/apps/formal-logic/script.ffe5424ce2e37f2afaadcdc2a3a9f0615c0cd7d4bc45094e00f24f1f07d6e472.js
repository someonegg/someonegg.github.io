'use strict';
(() => {
  const rules = {
    mp: {
      name: '肯定前件',
      premise: 'P',
      conclusion: 'Q',
      example: '如果下雨，地面就湿；下雨了；所以地面湿了。',
      second: (p) => p,
      result: (p, q) => q,
      explanation:
        '找不到反例：只要前提 P → Q 和 P 同时成立，结论 Q 就必然为真。其他几行里就算 Q 为假，也因为前提本身没有全真，算不上反例。',
    },
    ac: {
      name: '肯定后件',
      premise: 'Q',
      conclusion: 'P',
      example: '如果下雨，地面就湿；地面湿了；所以一定下雨了。',
      second: (p, q) => q,
      result: (p) => p,
      explanation:
        '反例在第三行：并没有下雨，但洒水器把地面淋湿了。两条前提都满足，结论“下雨了”却是假的。只要有一个反例，这种推理形式就不成立。',
    },
    mt: {
      name: '否定后件',
      premise: '¬Q',
      conclusion: '¬P',
      example: '如果下雨，地面就湿；地面不湿；所以没有下雨。',
      second: (p, q) => !q,
      result: (p) => !p,
      explanation: '只有第四行的前提全真。如果下雨，地面就会湿，这与地面干燥相冲突。因此可以排除下雨。',
    },
    da: {
      name: '否定前件',
      premise: '¬P',
      conclusion: '¬Q',
      example: '如果下雨，地面就湿；没有下雨；所以地面一定不湿。',
      second: (p) => !p,
      result: (p, q) => !q,
      explanation:
        '反例在第三行：没有下雨，但地面可能被洒水弄湿了。两条前提都成立，结论“地面不湿”却错了。没下雨，排不掉其他让地面变湿的原因。',
    },
  };
  const assignments = [
    [true, true],
    [true, false],
    [false, true],
    [false, false],
  ];
  const tabs = [...document.querySelectorAll('[data-rule]')];
  const word = (value) => (value ? '真' : '假');

  const rain = document.querySelector('#rain-toggle');
  const spray = document.querySelector('#spray-toggle');
  const on = (button) => button.getAttribute('aria-checked') === 'true';
  function updateScene() {
    const raining = on(rain);
    const wet = raining || on(spray);
    document.querySelector('#storm').style.display = raining ? '' : 'none';
    document.querySelector('#spray').style.display = on(spray) ? '' : 'none';
    document.querySelector('#water').style.display = wet ? '' : 'none';
    document.querySelector('#weather').textContent =
      (raining ? '下雨' : '晴天') + (wet ? ' · 地面湿' : ' · 地面干');
    const [verdict, reason] = raining
      ? [
          '这时结论为真',
          on(spray)
            ? '现在也在洒水。让雨停下来试试。'
            : '只看湿地面，能排除其他原因吗？',
        ]
      : wet
        ? ['找到了反例', '没有下雨，洒水也能打湿地面。']
        : ['地面还是干的', '试试打开洒水，让地面变湿。'];
    document.querySelector('#verdict').textContent = verdict;
    document.querySelector('#reason').textContent = reason;
    const index = assignments.findIndex(([p, q]) => p === raining && q === wet);
    const rows = [...document.querySelectorAll('#truth-body tr')];
    rows.forEach((row, i) => row.classList.toggle('current', index === i));
    document.querySelector('#scene-row').textContent =
      `蓝框对应开篇场景（第 ${index + 1} 行）。本行检查结果为“${rows[index].lastChild.textContent}”。`;
  }
  [rain, spray].forEach((button) =>
    button.addEventListener('click', () => {
      button.setAttribute('aria-checked', String(!on(button)));
      updateScene();
    }),
  );

  function selectRule(key, focus = false) {
    const rule = rules[key];
    tabs.forEach((tab) => {
      const selected = tab.dataset.rule === key;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && focus) tab.focus();
    });
    document.getElementById('rule-panel').setAttribute('aria-labelledby', `rule-${key}`);
    document.getElementById('rule-name').textContent = rule.name;
    document.getElementById('premise-two').textContent = rule.premise;
    document.getElementById('proof-conclusion').textContent = rule.conclusion;
    document
      .getElementById('premise-heading')
      .replaceChildren('前提 2', document.createElement('br'), rule.premise);
    document
      .getElementById('conclusion-heading')
      .replaceChildren('结论', document.createElement('br'), rule.conclusion);
    document.getElementById('rule-example').textContent = rule.example;
    const status = document.getElementById('validity');
    const valid = !assignments.some(([p, q]) => (!p || q) && rule.second(p, q) && !rule.result(p, q));
    status.textContent = valid ? '有效 · 无反例' : '无效 · 存在反例';
    status.classList.toggle('invalid', !valid);
    const body = document.getElementById('truth-body');
    body.replaceChildren();
    assignments.forEach(([p, q]) => {
      const conditional = !p || q;
      const second = rule.second(p, q);
      const conclusion = rule.result(p, q);
      const premisesTrue = conditional && second;
      const counterexample = premisesTrue && !conclusion;
      const row = document.createElement('tr');
      row.classList.toggle('premises-true', premisesTrue);
      row.classList.toggle('counterexample', counterexample);
      const check = counterexample ? '找到反例' : premisesTrue ? '结论为真' : '前提未全真';
      [word(p), word(q), word(conditional), word(second), word(conclusion), check].forEach((value) => {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.append(cell);
      });
      body.append(row);
    });
    document.getElementById('counter-explanation').textContent = rule.explanation;
    updateScene();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectRule(tab.dataset.rule));
    tab.addEventListener('keydown', (event) => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next !== undefined) {
        event.preventDefault();
        selectRule(tabs[next].dataset.rule, true);
      }
    });
  });
  selectRule('ac');
})();
