// 只引用原題。build.py 會校驗分組、題號及 optIn。
window.OptomFinal = (() => {
  const units = {
  "05 散光": {
    "歷屆國考": [
      "optom2-exam-u5-106-129",
      "optom2-exam-u5-106-132",
      "optom2-exam-u5-106-20",
      "optom2-exam-u5-107-115",
      "optom2-exam-u5-107-123",
      "optom2-exam-u5-107-124",
      "optom2-exam-u5-107-233",
      "optom2-exam-u5-107-236",
      "optom2-exam-u5-107-314",
      "optom2-exam-u5-107-336",
      "optom2-exam-u5-108-235",
      "optom2-exam-u5-109-331",
      "optom2-exam-u5-110-26",
      "optom2-exam-u5-111-23",
      "optom2-exam-u5-112-235",
      "optom2-exam-u5-113-235",
      "optom2-exam-u5-113-239"
    ],
    "教材跨引": [
      "optom2-exam-u2-106-sp-42",
      "optom2-exam-u2-106-sp-45",
      "optom2-exam-u2-106-vh-23",
      "optom2-exam-u2-106-vt-2",
      "optom2-exam-u2-107-vh-47",
      "optom2-exam-u2-108-st-32",
      "optom2-exam-u2-108-vh-21",
      "optom2-exam-u2-109-sp-33",
      "optom2-exam-u2-110-sp-30",
      "optom2-exam-u2-110-vh-25",
      "optom2-exam-u2-111-sp-35",
      "optom2-exam-u2-112-sp-36",
      "optom2-exam-u2-113-sp-40",
      "optom2-exam-u2-113-vh-18",
      "optom2-exam-u2-113-vh-19",
      "optom2-exam-u2-114-sp-40",
      "optom2-exam-u2-114-vh-24"
    ]
  },
  "06 色覺": {
    "歷屆國考": [
      "optom2-exam-u6-106-325",
      "optom2-exam-u6-106-9",
      "optom2-exam-u6-107-10",
      "optom2-exam-u6-107-212",
      "optom2-exam-u6-107-309",
      "optom2-exam-u6-107-311",
      "optom2-exam-u6-107-46",
      "optom2-exam-u6-108-10",
      "optom2-exam-u6-108-2",
      "optom2-exam-u6-108-212",
      "optom2-exam-u6-109-10",
      "optom2-exam-u6-109-311",
      "optom2-exam-u6-109-40",
      "optom2-exam-u6-110-11",
      "optom2-exam-u6-110-217",
      "optom2-exam-u6-113-10",
      "optom2-exam-u6-113-12",
      "optom2-exam-u6-113-13",
      "optom2-exam-u6-113-218",
      "optom2-exam-u6-114-211",
      "optom2-exam-u6-114-220"
    ]
  },
  "07 遮蓋": {
    "歷屆國考": [
      "optom2-exam-u7-106-213",
      "optom2-exam-u7-106-216",
      "optom2-exam-u7-106-217",
      "optom2-exam-u7-106-320",
      "optom2-exam-u7-106-7",
      "optom2-exam-u7-107-142",
      "optom2-exam-u7-107-317",
      "optom2-exam-u7-108-113",
      "optom2-exam-u7-108-211",
      "optom2-exam-u7-108-311",
      "optom2-exam-u7-108-313",
      "optom2-exam-u7-108-46",
      "optom2-exam-u7-108-8",
      "optom2-exam-u7-109-107",
      "optom2-exam-u7-109-111",
      "optom2-exam-u7-109-113",
      "optom2-exam-u7-109-114",
      "optom2-exam-u7-109-145",
      "optom2-exam-u7-109-150",
      "optom2-exam-u7-109-212",
      "optom2-exam-u7-109-312",
      "optom2-exam-u7-109-314",
      "optom2-exam-u7-109-317",
      "optom2-exam-u7-110-15",
      "optom2-exam-u7-110-214",
      "optom2-exam-u7-110-218",
      "optom2-exam-u7-111-13",
      "optom2-exam-u7-111-14",
      "optom2-exam-u7-111-15",
      "optom2-exam-u7-111-211",
      "optom2-exam-u7-111-218",
      "optom2-exam-u7-111-46",
      "optom2-exam-u7-112-213",
      "optom2-exam-u7-112-216",
      "optom2-exam-u7-112-49",
      "optom2-exam-u7-113-220",
      "optom2-exam-u7-113-31",
      "optom2-exam-u7-114-10",
      "optom2-exam-u7-114-35"
    ]
  },
  "08 眼動": {
    "歷屆國考": [
      "optom2-exam-u8-106-222",
      "optom2-exam-u8-106-36",
      "optom2-exam-u8-107-107",
      "optom2-exam-u8-107-108",
      "optom2-exam-u8-107-213",
      "optom2-exam-u8-108-108",
      "optom2-exam-u8-108-213",
      "optom2-exam-u8-108-314",
      "optom2-exam-u8-108-47",
      "optom2-exam-u8-109-109",
      "optom2-exam-u8-109-139",
      "optom2-exam-u8-109-141",
      "optom2-exam-u8-109-218",
      "optom2-exam-u8-109-313",
      "optom2-exam-u8-109-320",
      "optom2-exam-u8-110-212",
      "optom2-exam-u8-110-47",
      "optom2-exam-u8-111-12",
      "optom2-exam-u8-111-43",
      "optom2-exam-u8-111-9",
      "optom2-exam-u8-112-215",
      "optom2-exam-u8-112-218",
      "optom2-exam-u8-112-46",
      "optom2-exam-u8-112-9",
      "optom2-exam-u8-113-11",
      "optom2-exam-u8-113-2",
      "optom2-exam-u8-113-219",
      "optom2-exam-u8-114-214",
      "optom2-exam-u8-114-216",
      "optom2-exam-u8-114-9"
    ]
  },
  "09 特殊檢測": {
    "講義與期末複習": [
      "optom2-u9-q-1",
      "optom2-u9-q-10",
      "optom2-u9-q-11",
      "optom2-u9-q-12",
      "optom2-u9-q-13",
      "optom2-u9-q-14",
      "optom2-u9-q-15",
      "optom2-u9-q-16",
      "optom2-u9-q-2",
      "optom2-u9-q-3",
      "optom2-u9-q-4",
      "optom2-u9-q-5",
      "optom2-u9-q-6",
      "optom2-u9-q-7",
      "optom2-u9-q-8",
      "optom2-u9-q-9"
    ]
  },
  "視野回顧／延伸精選": {
    "05 散光": [
      "optom2-exam-u2-106-sp-50",
      "optom2-exam-u2-106-st-13",
      "optom2-exam-u2-106-vt-33",
      "optom2-exam-u2-107-sp-31",
      "optom2-exam-u2-107-sp-37",
      "optom2-exam-u2-107-st-35",
      "optom2-exam-u2-108-st-31",
      "optom2-exam-u2-109-vh-22",
      "optom2-exam-u2-109-vt-1",
      "optom2-exam-u2-109-vt-24",
      "optom2-exam-u2-110-sp-33",
      "optom2-exam-u2-110-sp-41",
      "optom2-exam-u2-111-vh-21",
      "optom2-exam-u2-111-vh-22",
      "optom2-exam-u2-112-sp-32",
      "optom2-exam-u2-113-sp-33",
      "optom2-exam-u2-113-vh-21",
      "optom2-exam-u2-114-sp-2",
      "optom2-u2-q-18",
      "optom2-u2-q-19",
      "optom2-u2-q-20",
      "optometry-moex-115-109-26",
      "optometry-moex-115-109-29",
      "optometry-moex-115-109-31"
    ],
    "07 遮蓋": [
      "lowvision-moex-115-109-30",
      "lowvision-moex-115-109-43"
    ],
    "08 眼動": [
      "eye-moex-115-109-22",
      "optometry-moex-115-109-13",
      "s114-optometry-exam108-u09-opt-q0147"
    ],
    "09 特殊檢測": [
      "optometry-moex-115-109-16",
      "optometry-moex-115-109-50",
      "optometry-moex-115-109-8"
    ],
    "視野回顧": [
      "optom2-exam-u3-107-st-15",
      "optom2-u3-q-36",
      "optom2-u3-q-4"
    ]
  },
  "另選補充": {
    "05 霧視條件": [
      "optometry-moex-115-109-28"
    ]
  },
  "疑義區": {
    "05 裂孔板": [
      "optom2-disputed-10823"
    ],
    "06 色覺": [
      "optom2-disputed-11213"
    ]
  }
};
  const questions = new Map(QB.questions.map(q => [q.id, q]));
  const exams = new Map(QB.exams.map(e => [e.id, e]));
  const books = new Map(), bookOf = new Map(), sources = {}, scopes = new Map();
  const unitNames = Object.keys(units);
  const extension = '視野回顧／延伸精選', bonus = '另選補充', disputed = '疑義區';
  const core = [], more = [];
  for (const [unit, topics] of Object.entries(units)) {
    for (const [name, ids] of Object.entries(topics)) {
      const id = 'optom-final-book/' + unit + '/' + name;
      const optIn = unit === disputed || unit === bonus;
      const years = new Set();
      for (const qid of ids) {
        bookOf.set(qid, id);
        sources[qid] = unit + ' · ' + name;
        const q = questions.get(qid), year = q.year ?? exams.get(q.exam).year;
        if (year) years.add(year);
      }
      books.set(id, { id, name, subj: 'optometry', path: [unit], count: ids.length,
        years: [...years], optIn, core: !optIn && unit !== extension, ids });
      if (!optIn) (unit === extension ? more : core).push(...ids);
    }
  }
  const shelves = [...books.values()];
  const groups = unitNames.map(unit => Object.values(units[unit]).flat());
  const choices = new Map([['核心', core], ['全精選', core.concat(more)],
    ...unitNames.map((name, i) => [name, groups[i]])]);
  for (const [name, ids] of choices) {
    scopes.set('optom-final/' + name, new Set(ids));
    if (name === '核心' || name === '全精選') {
      scopes.set('optom-final/' + name + '/含霧視補充', new Set(ids.concat(choices.get(bonus))));
    }
  }
  function render(menu, state, update) {
    function select(name, add = false) {
      const key = 'optom-final/' + name + (add ? '/含霧視補充' : '');
      const ids = scopes.get(key);
      state.exams = [key];
      state.years = [];
      state.subjects = [...new Set([...ids].map(id => Store.EX[Store.Q[id].exam].subj))];
      const chip = n => `<button class="chip ${n === name ? 'on' : ''}" aria-pressed="${n === name}" data-scope="${n}">${n} · ${choices.get(n).length}</button>`;
      menu.innerHTML = `<div class="row" style="flex-wrap:wrap">${chip('核心')}${chip('全精選')}</div>
        <div class="small-t mt mb">核心 140 題，選全精選再加 35 題。可單刷下列單元。</div>
        <div class="row" style="flex-wrap:wrap">${unitNames.slice(0, 6).map(chip).join('')}</div>
        <div class="mt small-t">${['核心','全精選'].includes(name) ? '<label><input type="checkbox" data-bonus ' + (add ? 'checked' : '') + '>另加霧視補充 1 題</label>' : chip(bonus)}
        ${chip(disputed)}</div><p class="dim small-t">疑義題另刷，講義推算與官方答案有差異。再按期末考可返回一般篩選。</p>`;
      OptomMock.mount(menu);
      menu.onchange = e => { if (e.target.matches('[data-bonus]')) select(name, e.target.checked); };
      update();
    }
    menu.onclick = e => {
      const b = e.target.closest('[data-scope]');
      if (b) select(b.dataset.scope);
    };
    select('核心');
  }
  return { subject: 'optometry', title: '視光學二期末考', folder: '⭐ 視光學二期末考',
    render, books, bookOf, sources, shelves, unitNames, scope: ids => scopes.get(ids?.[0]) };
})();

// 同一頁只保留一份一般篩選快照，兩科之間切換時不覆寫。
window.FinalExams = (() => {
  const modules = [EyeFinal, OptomFinal];
  const bySubject = sj => modules.find(m => m.subject === sj);
  const active = ids => modules.find(m => m.scope(ids));
  const books = new Map(modules.flatMap(m => [...m.books]));
  const hasBooks = ids => ids?.some(id => books.has(id));
  const inBook = (set, id) => modules.some(m => set.has(m.bookOf.get(id)));
  function source(ids, id) {
    const m = active(ids) || modules.find(m => ids.includes(m.bookOf.get(id)));
    return m ? m.sources[id] || '國考' : '';
  }
  function mount(state, update) {
    const rows = ['#fsj', '#fy'].map(id => U.$(id).closest('.frow'));
    const box = U.h('<section class="mb"><div class="row" style="flex-wrap:wrap"></div><div class="mt" style="border-left:3px solid #ecc359;padding-left:10px" hidden></div></section>');
    U.$('#bankFilters, #fsj').closest('.panel').querySelector('h2').after(box);
    const [bar, menu] = box.children;
    let previous, current;
    const sync = () => {
      for (const [sel, key] of [['#ft','types'], ['#fs','status'], ['#fstar','starOnly']]) {
        U.$$(sel + ' .chip').forEach(c => c.classList.toggle('on',
          Array.isArray(state[key]) ? state[key].includes(c.dataset.v) : state[key] === c.dataset.v));
      }
      if (U.$('#fq')) U.$('#fq').value = state.search || '';
      if (U.$('#ff')) U.$('#ff').value = state.favoriteFolder ? 'folder:' + state.favoriteFolder : state.favorites;
    };
    for (const m of modules) {
      const b = U.h(`<button class="px-btn gold" aria-expanded="false" id="${m === EyeFinal ? 'eye' : 'optom'}-final">${m.title}</button>`);
      bar.appendChild(b);
      b.onclick = () => {
        const open = current !== m;
        if (!current) {
          previous = {};
          for (const key of ['subjects','exams','years','types','status','starOnly','favorites','favoriteFolder','search']) previous[key] = state[key];
        }
        current = open ? m : null;
        menu.hidden = !open;
        rows.forEach(row => row.style.display = open ? 'none' : '');
        for (const button of bar.children) button.setAttribute('aria-expanded', String(open && button === b));
        if (open) {
          Object.assign(state, { types: U.$('#bankFilters') ? [] : ['single','multi','fill'],
            status: 'all', starOnly: false, favorites: 'all', favoriteFolder: '', search: '' });
          sync();
          m.render(menu, state, update);
        } else {
          Object.assign(state, previous);
          sync();
          update();
        }
      };
    }
  }
  return { bySubject, active, books, hasBooks, inBook, source, mount, scope: ids => active(ids)?.scope(ids) };
})();
