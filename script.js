// PILL SELECTION
const pillGroups = document.querySelectorAll('.pills');

pillGroups.forEach(group => {
  const isSingleSelect = group.id === 'readerType';

  group.querySelectorAll('.pill').forEach(pill => {
    pill.addEventListener('click', () => {
      if (isSingleSelect) {
        group.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
        pill.classList.add('active');
      } else {
        pill.classList.toggle('active');
      }
    });
  });
});

// DISCOVER - FIND MY BOOK
const discoverBtn = document.getElementById('discoverBtn');
const discoverResult = document.getElementById('discoverResult');

discoverBtn.addEventListener('click', async () => {
  const readerType = document.querySelector('#readerType .pill.active')?.dataset.value || 'any reader';
  const genres = [...document.querySelectorAll('#genre .pill.active')].map(p => p.dataset.value).join(', ') || 'any genre';
  const vibes = [...document.querySelectorAll('#vibe .pill.active')].map(p => p.dataset.value).join(', ') || 'any vibe';

  discoverResult.classList.remove('hidden');
  document.getElementById('discoverBooks').innerHTML = '<p style="text-align:center; color:#9a7a9a;">✨ Finding your perfect reads...</p>';

  await getBookRecommendations(readerType, genres, vibes);
});

// SURPRISE ME BUTTON
const surpriseBtn = document.getElementById('surpriseBtn');

surpriseBtn.addEventListener('click', async () => {
  const genres = ['fantasy', 'romance', 'thriller', 'sci-fi', 'historical fiction', 'literary fiction', 'mystery'];
  const vibes = ['cozy', 'dark and twisty', 'feel-good', 'makes you cry', 'thought-provoking', 'adventurous'];
  const randomGenre = genres[Math.floor(Math.random() * genres.length)];
  const randomVibe = vibes[Math.floor(Math.random() * vibes.length)];

  discoverResult.classList.remove('hidden');
  document.getElementById('discoverBooks').innerHTML = '<p style="text-align:center; color:#9a7a9a;">✨ Picking something magical for you...</p>';

  window.scrollTo({ top: document.getElementById('discover').offsetTop, behavior: 'smooth' });

  await getBookRecommendations('any reader', randomGenre, randomVibe);
});

// SHARED FUNCTION - GET BOOK RECOMMENDATIONS
async function getBookRecommendations(readerType, genres, vibes) {
  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer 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'
      },
      body: JSON.stringify({
        model: 'openrouter/free',
        max_tokens: 2000,
        messages: [
          {
            role: 'user',
            content: `You are a fun modern book advisor for The Reading Room.
Recommend EXACTLY 5 books for a ${readerType} who wants ${genres} with a ${vibes} vibe.

RULES:
- Recent popular books 2015 to 2024
- BookTok favourites and diverse authors
- No classics unless historical fiction is chosen
- EXACTLY 5 books

Use EXACTLY this format for every book, no extra punctuation or quotes:

1 TITLE by AUTHOR
Why: your reason here
Trigger warnings: warnings here or None

2 TITLE by AUTHOR
Why: your reason here
Trigger warnings: warnings here or None

3 TITLE by AUTHOR
Why: your reason here
Trigger warnings: warnings here or None

4 TITLE by AUTHOR
Why: your reason here
Trigger warnings: warnings here or None

5 TITLE by AUTHOR
Why: your reason here
Trigger warnings: warnings here or None

Bonus: title one, title two, title three`
          }
        ]
      })
    });

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || data.choices?.[0]?.message?.reasoning;
    if (content) {
      displayBooks(content);
    } else {
      document.getElementById('discoverBooks').innerHTML = '<p>Something went wrong. Please try again!</p>';
      console.log('API response:', data);
    }
  } catch (err) {
    document.getElementById('discoverBooks').innerHTML = '<p>Something went wrong. Please try again!</p>';
    console.log('Error:', err);
  }
}

// DISPLAY BOOKS
async function displayBooks(text) {
  const booksDiv = document.getElementById('discoverBooks');
  booksDiv.innerHTML = '';
  const lines = text.split('\n').map(l => l.trim()).filter(l => l);

  let currentBook = null;
  let bonusLine = '';

  for (const line of lines) {
    if (/^[1-5]\s/.test(line)) {
      if (currentBook) {
        booksDiv.appendChild(await createBookCard(currentBook));
      }
      const withoutNumber = line.replace(/^[1-5]\s+/, '');
      const byIndex = withoutNumber.toLowerCase().indexOf(' by ');
      if (byIndex !== -1) {
        currentBook = {
          title: withoutNumber.substring(0, byIndex).trim(),
          author: withoutNumber.substring(byIndex + 4).trim(),
          why: '',
          triggers: ''
        };
      }
    } else if (line.toLowerCase().startsWith('why:') && currentBook) {
      currentBook.why = line.substring(4).trim();
    } else if (line.toLowerCase().startsWith('trigger') && currentBook) {
      currentBook.triggers = line.replace(/trigger warnings?:\s*/i, '').trim();
    } else if (line.toLowerCase().startsWith('bonus:')) {
      bonusLine = line.substring(6).trim();
    }
  }

  if (currentBook) {
    booksDiv.appendChild(await createBookCard(currentBook));
  }

  if (bonusLine) {
    const bonus = document.createElement('div');
    bonus.className = 'bonus-section';
    bonus.innerHTML = `📚 You might also love: ${bonusLine}`;
    booksDiv.appendChild(bonus);
  }
}

// CREATE BOOK CARD
async function createBookCard(book) {
  const card = document.createElement('div');
  card.className = 'book-card';

  let coverUrl = null;
  try {
    const res = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(book.title + ' ' + book.author)}&limit=1&fields=cover_i,title`);
    const data = await res.json();
    const result = data.docs?.[0];
    if (result?.cover_i) {
      coverUrl = `https://covers.openlibrary.org/b/id/${result.cover_i}-M.jpg`;
    }
  } catch {}

  const coverHTML = coverUrl
    ? `<img class="book-cover" src="${coverUrl}" alt="${book.title}" />`
    : `<div class="book-cover-placeholder">📖</div>`;

  card.innerHTML = `
    ${coverHTML}
    <div class="book-info">
      <div class="book-title">${book.title}</div>
      <div class="book-author">by ${book.author}</div>
      <div class="book-why">✨ ${book.why}</div>
      <div class="book-triggers">⚠️ ${book.triggers}</div>
    </div>
  `;
  return card;
}
// READ-ALIKE
const readalikeBtn = document.getElementById('readalikeBtn');
const readalikeResult = document.getElementById('readalikeResult');

readalikeBtn.addEventListener('click', async () => {
  const inputBook = document.getElementById('readalikeInput').value.trim();

  if (!inputBook) {
    alert('Please enter a book title first!');
    return;
  }

  readalikeResult.classList.remove('hidden');
  document.getElementById('readalikeBooks').innerHTML = '<p style="text-align:center; color:#9a7a9a;">✨ Finding books just like that one...</p>';

  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer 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'
      },
      body: JSON.stringify({
        model: 'openrouter/free',
        max_tokens: 2000,
        messages: [
          {
            role: 'user',
            content: `You are a fun modern book advisor for The Reading Room.
The reader loved "${inputBook}" and wants EXACTLY 5 books that feel just like it.
Match the same vibe, themes, writing style and emotional tone.

RULES:
- Recent popular books 2015 to 2024 preferred
- BookTok favourites and diverse authors
- EXACTLY 5 books
- No classics

Use EXACTLY this format for every book, no extra punctuation or quotes:

1 TITLE by AUTHOR
Why: explain why it feels like ${inputBook}
Trigger warnings: warnings here or None

2 TITLE by AUTHOR
Why: explain why it feels like ${inputBook}
Trigger warnings: warnings here or None

3 TITLE by AUTHOR
Why: explain why it feels like ${inputBook}
Trigger warnings: warnings here or None

4 TITLE by AUTHOR
Why: explain why it feels like ${inputBook}
Trigger warnings: warnings here or None

5 TITLE by AUTHOR
Why: explain why it feels like ${inputBook}
Trigger warnings: warnings here or None

Bonus: title one, title two, title three`
          }
        ]
      })
    });

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || data.choices?.[0]?.message?.reasoning;
    if (content) {
      displayReadalikeBooks(content);
    } else {
      document.getElementById('readalikeBooks').innerHTML = '<p>Something went wrong. Please try again!</p>';
      console.log('API response:', data);
    }
  } catch (err) {
    document.getElementById('readalikeBooks').innerHTML = '<p>Something went wrong. Please try again!</p>';
    console.log('Error:', err);
  }
});

// DISPLAY READ-ALIKE BOOKS
async function displayReadalikeBooks(text) {
  const booksDiv = document.getElementById('readalikeBooks');
  booksDiv.innerHTML = '';
  const lines = text.split('\n').map(l => l.trim()).filter(l => l);

  let currentBook = null;
  let bonusLine = '';

  for (const line of lines) {
    if (/^[1-5]\s/.test(line)) {
      if (currentBook) {
        booksDiv.appendChild(await createBookCard(currentBook));
      }
      const withoutNumber = line.replace(/^[1-5]\s+/, '');
      const byIndex = withoutNumber.toLowerCase().indexOf(' by ');
      if (byIndex !== -1) {
        currentBook = {
          title: withoutNumber.substring(0, byIndex).trim(),
          author: withoutNumber.substring(byIndex + 4).trim(),
          why: '',
          triggers: ''
        };
      }
    } else if (line.toLowerCase().startsWith('why:') && currentBook) {
      currentBook.why = line.substring(4).trim();
    } else if (line.toLowerCase().startsWith('trigger') && currentBook) {
      currentBook.triggers = line.replace(/trigger warnings?:\s*/i, '').trim();
    } else if (line.toLowerCase().startsWith('bonus:')) {
      bonusLine = line.substring(6).trim();
    }
  }

  if (currentBook) {
    booksDiv.appendChild(await createBookCard(currentBook));
  }

  if (bonusLine) {
    const bonus = document.createElement('div');
    bonus.className = 'bonus-section';
    bonus.innerHTML = `📚 You might also love: ${bonusLine}`;
    booksDiv.appendChild(bonus);
  }
}