// In this order: something to load models from, somebody to talk to, and then the game, which cannot tell.
import './shelf.ts';
import './home.ts';
import '../../src/client/main.tsx';

document.getElementById('wait')?.remove();
