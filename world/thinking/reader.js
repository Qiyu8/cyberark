if (new URLSearchParams(location.search).has('work')) await import('./literary.js')
else await import('./book.js')
