async function loadBooks(){
  const res = await fetch('movie.json');
  const data = await res.json();
  return data.books;
}

const $ = sel => document.querySelector(sel);
const fmt = n => new Intl.NumberFormat('ru-RU').format(n);

function toast(msg){
  const host = $('#toasts');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  host.appendChild(el);
  setTimeout(()=>{el.style.opacity='0';el.style.transform='translateY(6px)';}, 2200);
  setTimeout(()=>el.remove(), 2600);
}

const store = {
  read(k, f){try{const v=localStorage.getItem(k);return v?JSON.parse(v):f}catch{return f}},
  write(k,v){localStorage.setItem(k,JSON.stringify(v))}
}

let RAW=[],books=[];
let deleted=new Set(store.read('books_deleted',[]));
let favs=new Set(store.read('books_favs',[]));
let state={q:'',sort:'rank'};

function render(){
  const q=state.q.trim().toLowerCase();
  let list=books.filter(b=>(b.title+" "+b.author).toLowerCase().includes(q));

  switch(state.sort){
    case 'title': list.sort((a,b)=>a.title.localeCompare(b.title,'ru')); break;
    case 'author': list.sort((a,b)=>a.author.localeCompare(b.author,'ru')); break;
    case 'year': list.sort((a,b)=>b.year-a.year); break;
    case 'rating': list.sort((a,b)=>b.rating-a.rating); break;
    default: list.sort((a,b)=>a.rank-b.rank);
  }

  $('#count').textContent=`${fmt(list.length)} книг`;
  $('#favCount').textContent=`избранных: ${fmt(favs.size)}`;

  const grid=$('#grid'); grid.innerHTML='';
  if(!list.length){$('#empty').hidden=false;return}else{$('#empty').hidden=true}

  for(const b of list){
    const card=document.createElement('article');
    card.className='card';
    card.innerHTML=`<div class="cover" style="background-image:url('${b.cover}')"></div>
    <button class="fav">${favs.has(b.id)?'★':'☆'}</button>
    <div class="content">
      <div class="meta"><div><div class="tag">Топ #${b.rank}</div></div><div class="rating">⭐ ${b.rating.toFixed(1)}</div></div>
      <div class="title-sm">${b.title}</div>
      <div class="author">${b.author} • ${b.year}</div>
      <div class="actions">
        <button class="btn small ghost" data-act="details">Подробнее</button>
        <button class="btn small warn" data-act="delete">Удалить</button>
      </div>
    </div>
    <div class="details"><div class="inner">${b.desc}</div></div>`;

    card.querySelector('[data-act="details"]').addEventListener('click',()=>{
      card.querySelector('.details').classList.toggle('open');
    });

    card.querySelector('[data-act="delete"]').addEventListener('click',()=>{
      deleted.add(b.id);store.write('books_deleted',[...deleted]);
      books=RAW.filter(x=>!deleted.has(x.id));
      toast(`Удалено: «${b.title}»`);render();
    });

    card.querySelector('.fav').addEventListener('click',e=>{
      if(favs.has(b.id))favs.delete(b.id);else favs.add(b.id);
      store.write('books_favs',[...favs]);
      e.currentTarget.textContent=favs.has(b.id)?'★':'☆';
      toast(favs.has(b.id)?`Добавлено в избранное: «${b.title}»`:`Удалено из избранного: «${b.title}»`);
      $('#favCount').textContent=`избранных: ${fmt(favs.size)}`;
    });

    grid.appendChild(card);
  }
}

$('#q').addEventListener('input',e=>{state.q=e.target.value;render()});
$('#sort').addEventListener('change',e=>{state.sort=e.target.value;render()});
$('#reset').addEventListener('click',()=>{state={q:'',sort:'rank'};$('#q').value='';$('#sort').value='rank';render()});
$('#export').addEventListener('click',()=>{
  const data={books:RAW.filter(b=>!deleted.has(b.id))};
  const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='my-top-books.json';a.click();URL.revokeObjectURL(a.href);
});
$('#import').addEventListener('change',async e=>{
  const f=e.target.files?.[0];if(!f)return;
  try{const txt=await f.text();const j=JSON.parse(txt);
    if(!j.books)throw Error();books=j.books;RAW=j.books;toast('Импортировано');render()
  }catch{toast('Ошибка импорта')}finally{e.target.value=''}
});

loadBooks().then(data=>{RAW=data;books=RAW.filter(b=>!deleted.has(b.id));render()});
