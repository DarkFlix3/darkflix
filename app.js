// ============================================================
// DarkFlix - Premium TMDB API & MyEmbed Iframe Player Client
// ============================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail, EmailAuthProvider, reauthenticateWithCredential, isSignInWithEmailLink, sendSignInLinkToEmail, signInWithEmailLink } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getDatabase, ref, set, get, update, child, remove, onValue, onDisconnect, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBbFh3nO5sZlqzWJQL6TeTmmUXoQRgsIUM",
  authDomain: "darkflix-76576.firebaseapp.com",
  databaseURL: "https://darkflix-76576-default-rtdb.firebaseio.com",
  projectId: "darkflix-76576",
  storageBucket: "darkflix-76576.firebasestorage.app",
  messagingSenderId: "153852150813",
  appId: "1:153852150813:web:511f245f28b8eafd6b32f4",
  measurementId: "G-7GTWH9VPMJ"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

// ============================================================
// Segurança contra Inspeção e Proteção de Dados (Avançado)
// ============================================================
(function() {
  // Detectar se estamos num WebView (APK) — pular verificações pesadas lá
  const isWebView = /wv|WebView|Android.*Version\/[0-9]/.test(navigator.userAgent)
    || window.matchMedia('(display-mode: standalone)').matches
    || navigator.standalone === true;

  // Desativar clique direito (Menu de contexto)
  document.addEventListener('contextmenu', event => event.preventDefault());

  // Bloquear atalhos do teclado comuns para inspeção e ver código-fonte
  document.addEventListener('keydown', event => {
    // F12 (Código 123)
    if (event.keyCode === 123) {
      event.preventDefault();
      return false;
    }
    // Ctrl+Shift+I (Código 73), Ctrl+Shift+J (Código 74), Ctrl+Shift+C (Código 67)
    if (event.ctrlKey && event.shiftKey && (event.keyCode === 73 || event.keyCode === 74 || event.keyCode === 67)) {
      event.preventDefault();
      return false;
    }
    // Ctrl+U (Ver código-fonte, Código 85)
    if (event.ctrlKey && event.keyCode === 85) {
      event.preventDefault();
      return false;
    }
    // Ctrl+S (Salvar página, Código 83)
    if (event.ctrlKey && event.keyCode === 83) {
      event.preventDefault();
      return false;
    }
  });

  // Só executar verificações pesadas em navegadores desktop, não em WebView/APK
  // No APK não existe DevTools, então debugger e console.clear são desperdício de CPU
  if (!isWebView) {
    // Limpar console periodicamente para evitar injeção e leitura de scripts
    setInterval(() => {
      console.clear();
    }, 3000);

    // Detector inteligente de DevTools (Mecanismo de Autodestruição da Página)
    // Se as ferramentas estiverem abertas, o comando debugger causará uma pausa
    // que atrasará a execução do script. Medimos esse tempo e tomamos providências.
    setInterval(() => {
      const startTime = performance.now();
      debugger;
      const endTime = performance.now();
      
      // Se demorar mais que 100ms, significa que o DevTools estava aberto e pausou no debugger
      if (endTime - startTime > 100) {
        document.body.innerHTML = `
          <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; height:100vh; background:#12121a; color:#e50914; font-family:'Montserrat', sans-serif; text-align:center; padding:20px; z-index:999999; position:fixed; inset:0;">
            <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom:20px;"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            <h1 style="font-size:2rem; font-weight:800; margin-bottom:10px; text-transform:uppercase; letter-spacing:1px;">Acesso Bloqueado</h1>
            <p style="color:#a0aec0; font-size:1rem; max-width:450px; line-height:1.5;">Ferramentas de inspeção detectadas. Por motivos de segurança, sua sessão foi encerrada.</p>
          </div>
        `;
        setTimeout(() => {
          window.location.replace("about:blank");
        }, 1500);
      }
    }, 2000);
  }
})();

// ============================================================
// Proteção de WebView (APK Android) contra Erros de Anúncios (net::ERR_UNKNOWN_URL_SCHEME, intent://, shopee://)
// ============================================================
(function protectWebViewFromAdCrashes() {
  // 1. Interceptar popups window.open para impedir esquemas como intent://, market://, shopee:// de travarem o APK
  const originalOpen = window.open;
  window.open = function(url, target, features) {
    if (url && typeof url === 'string') {
      const lower = url.toLowerCase();
      if (
        lower.startsWith('intent:') ||
        lower.startsWith('market:') ||
        lower.startsWith('shopee') ||
        lower.startsWith('app:') ||
        lower.startsWith('android-app:')
      ) {
        console.warn('[APK Ad Guard] Pop-up de esquema externo bloqueado:', url);
        return null; // Bloqueia esquemas externos que travam o WebView no APK
      }
    }
    try {
      return originalOpen.apply(this, arguments);
    } catch (err) {
      console.warn('[APK Ad Guard] Pop-up interceptado com sucesso:', err);
      return null;
    }
  };

  // 2. Tratar erros globais de esquemas desconhecidos em WebViews Android
  window.addEventListener('error', function(e) {
    if (e && e.message && (e.message.includes('ERR_UNKNOWN_URL_SCHEME') || e.message.includes('intent://') || e.message.includes('shopee'))) {
      console.warn('[APK Ad Guard] Suprimido erro de esquema de anúncio no WebView:', e.message);
      if (e.preventDefault) e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
      return true;
    }
  }, true);

  // 3. Ocultar completamente qualquer mensagem do Erro 2501 (SSL connection could not complete)
  const originalAlert = window.alert;
  window.alert = function(msg) {
    if (msg && (String(msg).includes('2501') || String(msg).toLowerCase().includes('ssl') || String(msg).toLowerCase().includes('connection could not complete'))) {
      console.warn('[APK Guard] Mensagem de Erro 2501 ocultada:', msg);
      return;
    }
    return originalAlert.apply(this, arguments);
  };

  window.addEventListener('error', function(e) {
    const errorMsg = String(e && (e.message || (e.error && e.error.message) || ''));
    if (errorMsg && (errorMsg.includes('2501') || errorMsg.toLowerCase().includes('ssl') || errorMsg.toLowerCase().includes('connection could not complete'))) {
      if (e.preventDefault) e.preventDefault();
      if (e.stopPropagation) e.stopPropagation();
      return true;
    }
  }, true);

  window.addEventListener('unhandledrejection', function(e) {
    const reason = String(e && e.reason ? e.reason : '');
    if (reason && (reason.includes('2501') || reason.toLowerCase().includes('ssl') || reason.toLowerCase().includes('connection could not complete'))) {
      if (e.preventDefault) e.preventDefault();
      return true;
    }
  });
})();

const AVATAR_CATEGORIES = [
  {
    title: 'Invocação do Mal',
    avatars: [
      { id: 'annabelle', name: 'Annabelle', url: 'assets/avatars/annabelle.jpg' },
      { id: 'homem_torto', name: 'Homem Torto', url: 'assets/avatars/homem_torto.jpg' },
      { id: 'a_freira', name: 'A Freira', url: 'assets/avatars/a_freira.jpg' },
      { id: 'lorraine_warren', name: 'Lorraine Warren', url: 'assets/avatars/lorraine_warren.jpg' },
      { id: 'ed_warren', name: 'Ed Warren', url: 'assets/avatars/ed_warren.jpg' }
    ]
  },
  {
    title: 'Breaking Bad',
    avatars: [
      { id: 'breaking_bad', name: 'Heisenberg', url: 'assets/avatars/walter_white.jpg' }
    ]
  },
  {
    title: 'Stranger Things',
    avatars: [
      { id: 'stranger_things', name: 'Eleven', url: 'assets/avatars/eleven.png' }
    ]
  },
  {
    title: 'Peaky Blinders',
    avatars: [
      { id: 'tommy_shelby', name: 'Tommy Shelby', url: 'assets/avatars/tommy_shelby.png' }
    ]
  },
  {
    title: 'Game of Thrones',
    avatars: [
      { id: 'daenerys', name: 'Daenerys', url: 'assets/avatars/daenerys.png' }
    ]
  },
  {
    title: 'Hora de Aventura',
    avatars: [
      { id: 'finn', name: 'Finn', url: 'assets/avatars/finn.jpg' },
      { id: 'jake', name: 'Jake', url: 'assets/avatars/jake.jpg' },
      { id: 'marceline', name: 'Marceline', url: 'assets/avatars/marceline.jpg' },
      { id: 'bmo', name: 'BMO', url: 'assets/avatars/bmo.jpg' },
      { id: 'the_lich', name: 'The Lich', url: 'assets/avatars/the_lich.jpg' }
    ]
  },
  {
    title: 'Supernatural',
    avatars: [
      { id: 'dean_winchester', name: 'Dean Winchester', url: 'assets/avatars/dean_winchester.jpg' },
      { id: 'sam_winchester', name: 'Sam Winchester', url: 'assets/avatars/sam_winchester.jpg' },
      { id: 'castiel', name: 'Castiel', url: 'assets/avatars/castiel.jpg' },
      { id: 'crowley', name: 'Crowley', url: 'assets/avatars/crowley.jpg' },
      { id: 'ruby', name: 'Ruby', url: 'assets/avatars/ruby.jpg' }
    ]
  },
  {
    title: 'Jujutsu Kaisen',
    avatars: [
      { id: 'yuji_itadori', name: 'Yuji Itadori', url: 'assets/avatars/yuji_itadori.jpg' },
      { id: 'satoru_gojo', name: 'Satoru Gojo', url: 'assets/avatars/satoru_gojo.jpg' },
      { id: 'mahito', name: 'Mahito', url: 'assets/avatars/mahito.jpg' },
      { id: 'nobara_kugisaki', name: 'Nobara Kugisaki', url: 'assets/avatars/nobara_kugisaki.jpg' },
      { id: 'toji_fushiguro', name: 'Toji Fushiguro', url: 'assets/avatars/toji_fushiguro.jpg' }
    ]
  }
];

const PRESET_AVATARS = AVATAR_CATEGORIES.flatMap(cat => cat.avatars);



// ---------- State ----------
const STATE = {
  currentPage: 'auth',
  currentUser: null,
  currentProfile: null,
  allProfiles: {},
  manageProfilesMode: false,
  selectedAvatarUrl: PRESET_AVATARS[0].url,
  
  // Auth state
  authMode: 'login',
  
  // PIN pad state
  pinTargetProfileId: null,
  pinAccumulator: '',

  favorites: [],
  inProgress: [],
  currentMovieDetail: null,
  searchDebounce: null,
  tmdbApiKey: '1084015975402c8b0a0b81e807d2f7c8',
  featuredId: localStorage.getItem('darkflix_featured_id') || '157336', // Interstellar default
  featuredType: localStorage.getItem('darkflix_featured_type') || 'movie',
  heroTrailerTimeout: null,
  modalTrailerTimeout: null,
  heroTrailerPlaying: true,
  heroTrailerMuted: false,
  modalTrailerPlaying: true,
  modalTrailerMuted: false,
  selectedCanalCategory: 'aberto',
  maintenanceChannels: {},
  hiddenChannels: {},
  watchStart: null,
  watchInterval: null,
  currentWatchItem: null,
  nextEpisodeInfo: null,
  sessionConsecutiveEpisodes: 0,
  sessionSeriesStreaks: {},
  _sessionCreditedKeys: {},
  _advancingEpisode: false,
  watchMetaCache: {},
  achievementFilter: 'todas',
  bookReadTimer: null,
  devicesListenerRef: null,
  adminVisitsListener: null,
  adminUniqueDevicesListener: null,
  adminOnlineListener: null,
  adminDetailPanelType: null, // 'unique' or 'online' or 'subscription' or null
  adminDetailListener: null,
  adminSubscriptionsListener: null,
  subscription: null,
  onlineOnDisconnectSet: false,
  endedRoomsCurrentPage: 1,

  // Watch Party state
  roomActive: false,
  roomCode: null,
  isHost: false,
  roomListener: null,
  chatListener: null,
  participantsListener: null,
  typingListener: null,
  lobbyListener: null,
  participantRegistered: false,
  isMicActive: false,
  mutedParticipants: [],
  unreadChatCount: 0,
  activeCanalId: null,
  attachedFileBase64: null,
  attachedFileName: null,
  attachedFileType: null,
  
  // WebRTC Audio state
  localVoiceStream: null,
  peerConnections: {},
  remoteAudios: {},
  voiceUnsubscribers: {},
  myLastSpeakingState: false,
  myLastMicActiveState: false, // New property
  systemLeaveMsgId: null,
  audioCtx: null,
  previousParticipantIds: null,
  bookReaderZoom: 100
};

  // ---------- Genre Maps ----------
  const GENRE_MAP = {
    28: "Ação",
    12: "Aventura",
    16: "Animação",
    35: "Comédia",
    80: "Crime",
    99: "Documentário",
    18: "Drama",
    10751: "Família",
    14: "Fantasia",
    36: "História",
    27: "Terror",
    10402: "Música",
    9648: "Mistério",
    10749: "Romance",
    878: "Ficção Científica",
    10770: "Cinema TV",
    53: "Thriller",
    10752: "Guerra",
    37: "Faroeste",
    10759: "Ação & Aventura",
    10762: "Kids",
    10763: "News",
    10764: "Reality",
    10765: "Sci-Fi & Fantasy",
    10766: "Soap",
    10767: "Talk",
    10768: "War & Politics"
  };

  const PORTUGUESE_GENRES = {
    "Ação": 28,
    "Aventura": 12,
    "Animação": 16,
    "Comédia": 35,
    "Crime": 80,
    "Drama": 18,
    "Fantasia": 14,
    "Terror": 27,
    "Ficção Científica": 878,
    "Thriller": 53
  };

  // Anime-specific genre map (TMDB TV genre IDs relevant to anime)
  const ANIME_GENRES = {
    "Ação & Aventura": 10759,
    "Comédia": 35,
    "Drama": 18,
    "Fantasia": 14,
    "Ficção Científica": 10765,
    "Romance": 10749,
    "Terror": 27,
    "Mistério": 9648,
    "Slice of Life": 18,
    "Animação": 16
  };

  // ---------- DOM Elements Cache ----------
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  let DOM = {};
  function initDOM() {
    DOM = {
      header: $('#header'),
      navMenu: $('#nav-menu'),
      menuToggle: $('#menu-toggle'),
      searchInput: $('#search-input'),
      logoHome: $('#logo-home'),
      
      // Hero
      heroBackdrop: $('#hero-backdrop'),
      heroBadge: $('#hero-badge'),
      heroTitle: $('#hero-title'),
      heroRating: $('#hero-rating'),
      heroYear: $('#hero-year'),
      heroDuration: $('#hero-duration'),
      heroGenres: $('#hero-genres'),
      heroMeta: $('#hero-meta'),
      heroDescription: $('#hero-description'),
      heroWatchBtn: $('#hero-watch-btn'),
      heroInfoBtn: $('#hero-info-btn'),
      heroTrailer: $('#hero-trailer'),
      heroTrailerIframe: $('#hero-trailer-iframe'),
      heroTrailerControls: $('#hero-trailer-controls'),
      heroTrailerPlayPause: $('#hero-trailer-play-pause'),
      heroTrailerMuteUnmute: $('#hero-trailer-mute-unmute'),
      
      // Pages wrapper
      homeContent: $('#home-content'),
      pages: {
        auth: $('#page-auth'),
        profiles: $('#page-profiles'),
        home: $('#page-home'),
        movies: $('#page-movies'),
        series: $('#page-series'),
        animes: $('#page-animes'),
        books: $('#page-books'),
        canais: $('#page-canais'),
        search: $('#page-search'),
        favorites: $('#page-favorites'),
        admin: $('#page-admin'),
        devices: $('#page-devices'),
        rooms: $('#page-rooms'),
        activation: $('#page-activation'),
        'subscription-detail': $('#page-subscription-detail')
      },
      
      // Grid lists
      moviesGridAll: $('#movies-grid-all'),
      seriesGridAll: $('#series-grid-all'),
      moviesFilterBar: $('#movies-filter-bar'),
      seriesFilterBar: $('#series-filter-bar'),
      animesGridAll: $('#animes-grid-all'),
      animesFilterBar: $('#animes-filter-bar'),
      booksGridAll: $('#books-grid-all'),
      booksFilterBar: $('#books-filter-bar'),
      
      // Search page
      searchResultsTitle: $('#search-results-title'),
      searchResultsGrid: $('#search-results-grid'),
      noResults: $('#no-results'),
      
      // Detail Modal
      detailModal: $('#detail-modal'),
      modalHero: $('#modal-hero'),
      modalTitle: $('#modal-title'),
      modalRating: $('#modal-rating'),
      modalYear: $('#modal-year'),
      modalDuration: $('#modal-duration'),
      modalTypeBadge: $('#modal-type-badge'),
      modalGenres: $('#modal-genres'),
      modalDescription: $('#modal-description'),
      modalWatchBtn: $('#modal-watch-btn'),
      modalFavoriteBtn: $('#modal-favorite-btn'),
      modalFavoriteText: $('#modal-favorite-text'),
      modalCloseBtn: $('#modal-close-btn'),
      modalHeroTrailer: $('#modal-hero-trailer'),
      modalTrailerIframe: $('#modal-trailer-iframe'),
      modalTrailerControls: $('#modal-trailer-controls'),
      modalTrailerPlayPause: $('#modal-trailer-play-pause'),
      modalTrailerMuteUnmute: $('#modal-trailer-mute-unmute'),
      modalSeriesSelector: $('#modal-series-selector'),
      modalSeasonSelect: $('#modal-season-select'),
      modalEpisodesList: $('#modal-episodes-list'),
      
      // Cinema mode
      cinemaMode: $('#cinema-mode'),
      cinemaBlockerTop: $('#cinema-blocker-top'),
      cinemaTopLeftMask: $('#cinema-top-left-mask'),
      cinemaTopRightMask: $('#cinema-top-right-mask'),
      cinemaIframe: $('#cinema-iframe'),
      cinemaVideo: $('#cinema-video'),
      cinemaTitle: $('#cinema-title'),
      cinemaCloseBtn: $('#cinema-close-btn'),
      cinemaExternalBtn: $('#cinema-external-btn'),
      cinemaRewindBtn: $('#cinema-rewind-btn'),
      cinemaForwardBtn: $('#cinema-forward-btn'),
      cinemaFullscreenBtn: $('#cinema-fullscreen-btn'),
      cinemaNextEpBtn: $('#cinema-next-ep-btn'),
      cinemaServerBar: $('#cinema-server-bar'),
      cinemaServerButtons: $('#cinema-server-buttons'),
      
      // Watch Party sidebar elements
      cinemaGuestBlocker: $('#cinema-guest-blocker'),
      cinemaPauseScreen: $('#cinema-pause-screen'),
      watchPartySidebar: $('#watch-party-sidebar'),
      roomCodeDisplay: $('#room-code-display'),
      btnCopyRoomLink: $('#btn-copy-room-link'),
      btnCloseSidebarChat: $('#btn-close-sidebar-chat'),
      partyParticipantsList: $('#party-participants-list'),
      partyChatLogs: $('#party-chat-logs'),
      partyChatForm: $('#party-chat-form'),
      partyChatInput: $('#party-chat-input'),
      btnTogglePartyMic: $('#btn-toggle-party-mic'),
      btnExitPartyRoom: $('#btn-exit-party-room'),
      watchPartyFloatingControls: $('#watch-party-floating-controls'),
      btnExpandSidebarChat: $('#btn-expand-sidebar-chat'),
      partyUnreadBadge: $('#party-unread-badge'),
      
      // Watch Party Chat Enhancements
      btnAttachFile: $('#btn-attach-file'),
      partyFileInput: $('#party-file-input'),
      btnEmojiPicker: $('#btn-emoji-picker'),
      emojiPickerContainer: $('#emoji-picker-container'),
      partyFilePreview: $('#party-file-preview'),
      partyFilePreviewImg: $('#party-file-preview-img'),
      partyFilePreviewName: $('#party-file-preview-name'),
      btnRemoveFilePreview: $('#btn-remove-file-preview'),
      chatImageModal: $('#chat-image-modal'),
      chatImageLightboxImg: $('#chat-image-lightbox-img'),
      chatImageModalCloseBtn: $('#chat-image-modal-close-btn'),
      
      // Mobile categories accordion
      mobileMoviesTrigger: $('#mobile-movies-trigger'),
      mobileMoviesList: $('#mobile-movies-list'),
      mobileSeriesTrigger: $('#mobile-series-trigger'),
      mobileSeriesList: $('#mobile-series-list'),
      mobileAnimesTrigger: $('#mobile-animes-trigger'),
      mobileAnimesList: $('#mobile-animes-list'),
      mobileBooksTrigger: $('#mobile-books-trigger'),
      mobileBooksList: $('#mobile-books-list'),

      // Book Reader Modal
      bookReaderModal: $('#book-reader-modal'),
      bookReaderIframe: $('#book-reader-iframe'),
      bookReaderTitle: $('#book-reader-title'),
      bookReaderBadge: $('#book-reader-badge'),
      bookReaderExternalBtn: $('#book-reader-external-btn'),
      bookReaderFullscreenBtn: $('#book-reader-fullscreen-btn'),
      bookReaderCloseBtn: $('#book-reader-close-btn'),
  
      // Desktop categories dropdown
      categoriesWrapper: $('#nav-categories-wrapper'),
      categoriesBtn: $('#nav-categories-btn'),
      categoriesDropdown: $('#categories-dropdown'),
      
      // Auth and profile UI
      authForm: $('#auth-form'),
      authEmail: $('#auth-email'),
      authPassword: $('#auth-password'),
      authConfirmGroup: $('#confirm-password-group'),
      authConfirmPassword: $('#auth-confirm-password'),
      btnAuthSubmit: $('#btn-auth-submit'),
      authTitle: $('#auth-title'),
      authSwitchText: $('#auth-switch-text'),
      btnAuthSwitch: $('#btn-auth-switch'),
      headerProfileWrapper: $('#header-profile-wrapper'),
      headerAvatar: $('#header-avatar'),
      profileMenuBtn: $('#profile-menu-btn'),
      profileDropdown: $('#profile-dropdown'),
      profileDropdownList: $('#profile-dropdown-list'),
      btnDropdownManage: $('#btn-dropdown-manage'),
      btnDropdownLogout: $('#btn-dropdown-logout'),
      profilesGrid: $('#profiles-grid'),
      btnManageProfiles: $('#btn-manage-profiles'),
      pinModal: $('#pin-modal'),
      pinCloseBtn: $('#pin-close-btn'),
      profileEditModal: $('#profile-edit-modal'),
      avatarPickerModal: $('#avatar-picker-modal'),
      editProfileAvatarImg: $('#edit-profile-avatar-img'),
      btnChangeAvatar: $('#btn-change-avatar'),
      editProfileName: $('#edit-profile-name'),
      editProfilePin: $('#edit-profile-pin'),
      btnProfileSave: $('#btn-profile-save'),
      btnProfileCancel: $('#btn-profile-cancel'),
      btnProfileDelete: $('#btn-profile-delete'),
      avatarPickerCloseBtn: $('#avatar-picker-close-btn'),
      avatarPickerSectionsContainer: $('#avatar-picker-sections-container'),
      
      toastContainer: $('#toast-container'),
      footer: $('#main-footer')
    };
  }

  // ---------- TMDB API Layer ----------
  async function tmdbFetch(endpoint, params = {}) {
    if (!STATE.tmdbApiKey) {
      throw new Error('API Key não configurada');
    }

    const queryParams = new URLSearchParams({
      api_key: STATE.tmdbApiKey,
      language: 'pt-BR',
      ...params
    });

    const url = `https://api.themoviedb.org/3${endpoint}?${queryParams.toString()}`;
    const cacheKey = `tmdb_cache_${url}`;
    
    // Try to get from session cache
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (e) {}
    }

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Erro na chamada TMDB API: ${response.status}`);
    }

    const data = await response.json();
    
    // Save to session cache
    try {
      sessionStorage.setItem(cacheKey, JSON.stringify(data));
    } catch (e) {}

    return data;
  }

  async function fetchTrailerUrl(id, type) {
    try {
      const data = await tmdbFetch(`/${type}/${id}/videos`);
      const videos = data.results || [];
      // Prefer official Trailer, then any Teaser, then any YouTube video
      const trailer = videos.find(v => v.type === 'Trailer' && v.site === 'YouTube')
        || videos.find(v => v.type === 'Teaser' && v.site === 'YouTube')
        || videos.find(v => v.site === 'YouTube');
      if (trailer) {
        // Clean origin check for WebView/APK (prevents YouTube Error 150/153 on mobile)
        const originParam = (window.location.origin && window.location.origin.startsWith('http')) 
          ? `&origin=${encodeURIComponent(window.location.origin)}` 
          : '';
        return `https://www.youtube-nocookie.com/embed/${trailer.key}?autoplay=1&mute=1&controls=0&loop=1&playlist=${trailer.key}&modestbranding=1&rel=0&iv_load_policy=3&showinfo=0&enablejsapi=1&playsinline=1${originParam}`;
      }
    } catch (e) {
      console.warn("Falha ao buscar trailer do vídeo", e);
    }
    return '';
  }

  // ---------- YouTube Player Controls via PostMessage ----------
  const ICONS = {
    play: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>`,
    pause: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>`,
    muted: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`,
    unmuted: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`
  };

  function sendTrailerCommand(iframe, func, args = []) {
    if (iframe && iframe.contentWindow) {
      try {
        iframe.contentWindow.postMessage(JSON.stringify({
          event: 'command',
          func: func,
          args: args
        }), '*');
      } catch (e) {
        console.error("Error sending postMessage to YouTube player:", e);
      }
    }
  }

  function updateTrailerControlsUI(prefix, isPlaying, isMuted) {
    const playPauseBtn = DOM[`${prefix}TrailerPlayPause`];
    const muteUnmuteBtn = DOM[`${prefix}TrailerMuteUnmute`];
    
    if (playPauseBtn) {
      playPauseBtn.innerHTML = isPlaying ? ICONS.pause : ICONS.play;
      playPauseBtn.title = isPlaying ? 'Pausar Trailer' : 'Reproduzir Trailer';
    }
    if (muteUnmuteBtn) {
      muteUnmuteBtn.innerHTML = isMuted ? ICONS.muted : ICONS.unmuted;
      muteUnmuteBtn.title = isMuted ? 'Ativar Som' : 'Silenciar';
    }
  }

  async function saveWatchProgress(id, title, type, details = {}) {
    if (!STATE.currentUser || !STATE.currentProfile) return;

    // Try to find the item in STATE.inProgress to preserve existing metadata
    const existing = STATE.inProgress.find(x => Number(x.id) === Number(id));
    const movie = STATE.currentMovieDetail || existing || {};

    const progressItem = {
      id: Number(id),
      title: movie.title || movie.name || title,
      name: movie.name || movie.title || title,
      poster_path: movie.poster_path || details.poster_path || '',
      backdrop_path: movie.backdrop_path || details.backdrop_path || '',
      vote_average: movie.vote_average || 0,
      release_date: movie.release_date || movie.first_air_date || '',
      first_air_date: movie.first_air_date || movie.release_date || '',
      media_type: type,
      timestamp: Date.now(),
      ...details
    };

    try {
      const itemRef = ref(db, `users/${STATE.currentUser.uid}/profiles/${STATE.currentProfile.id}/in_progress/${id}`);
      await set(itemRef, progressItem);
      
      STATE.inProgress = STATE.inProgress.filter(x => Number(x.id) !== Number(id));
      STATE.inProgress.unshift(progressItem);
      if (STATE.inProgress.length > 12) {
        STATE.inProgress.pop();
      }
    } catch (err) {
      console.error("Error saving progress to Firebase:", err);
    }
  }

  // Desinscrever-se dos ouvintes do painel admin para poupar recursos
  function pararOuvintesAdmin() {
    if (STATE.adminVisitsListener) {
      STATE.adminVisitsListener();
      STATE.adminVisitsListener = null;
    }
    if (STATE.adminUniqueDevicesListener) {
      STATE.adminUniqueDevicesListener();
      STATE.adminUniqueDevicesListener = null;
    }
    if (STATE.adminOnlineListener) {
      STATE.adminOnlineListener();
      STATE.adminOnlineListener = null;
    }
    if (STATE.adminDetailListener) {
      STATE.adminDetailListener();
      STATE.adminDetailListener = null;
    }
    if (STATE.adminSubscriptionsListener) {
      STATE.adminSubscriptionsListener();
      STATE.adminSubscriptionsListener = null;
    }
    if (STATE.adminKeysListener) {
      STATE.adminKeysListener();
      STATE.adminKeysListener = null;
    }
    pararControleCronometroAdminSubs();
    STATE.adminDetailPanelType = null;
  }

  // ---------- Navigation ----------
  function navigateTo(page) {
    STATE.currentPage = page;
    
    // Hide header links & search if on auth, profiles, or activation page, or devices/rooms page without active profile
    const hideHeaderNav = (page === 'auth' || page === 'profiles' || page === 'activation' || ((page === 'devices' || page === 'rooms') && !STATE.currentProfile));
    if (DOM.navMenu) {
      DOM.navMenu.style.visibility = hideHeaderNav ? 'hidden' : 'visible';
    }
    if (DOM.menuToggle) {
      DOM.menuToggle.style.display = hideHeaderNav ? 'none' : '';
    }
    if (DOM.logoHome) {
      DOM.logoHome.style.pointerEvents = (page === 'auth' || page === 'activation') ? 'none' : 'auto';
    }
    
    // Force solid blurred dark header background on inner pages to prevent clashing content
    if (DOM.header) {
      if (page !== 'home' && page !== 'auth' && page !== 'profiles' && page !== 'devices' && page !== 'rooms' && page !== 'activation' && page !== 'subscription-detail') {
        DOM.header.classList.add('scrolled');
      } else {
        DOM.header.classList.toggle('scrolled', window.scrollY > 20 || page === 'auth' || page === 'profiles' || page === 'activation' || ((page === 'devices' || page === 'rooms') && !STATE.currentProfile));
      }
    }

    if (page !== 'subscription-detail' && subscriptionCountdownInterval) {
      clearInterval(subscriptionCountdownInterval);
      subscriptionCountdownInterval = null;
    }
    
    // Toggle footer visibility: hide on auth, profiles, and devices/rooms without active profile
    if (DOM.footer) {
      if (DOM.footer) DOM.footer.style.display = (page === 'auth' || page === 'profiles' || ((page === 'devices' || page === 'rooms') && !STATE.currentProfile)) ? 'none' : 'block';
    }
    
    // Reset page visibility
    Object.keys(DOM.pages).forEach((key) => {
      if (DOM.pages[key]) DOM.pages[key].classList.toggle('active', key === page);
    });

    // Update active nav link
    $$('.nav-link').forEach((link) => {
      link.classList.toggle('active', link.dataset.page === page);
    });

    // Mobile menu reset
    DOM.navMenu.classList.remove('open');
    DOM.menuToggle.classList.remove('active');
    document.body.classList.remove('menu-open');
    
    // Trailers stop
    stopMainHeroTrailer();
    closeDetail();
    stopCanalPlayer();
    
    // Limpar Twitch showcase e ocultar sidebar ao mudar de página
    const sidebar = document.getElementById('twitch-sidebar');
    if (sidebar) sidebar.style.display = 'none';
    const pageCanais = document.getElementById('page-canais');
    if (pageCanais) pageCanais.classList.remove('has-twitch-sidebar');
    if (showcaseInterval) {
      clearInterval(showcaseInterval);
      showcaseInterval = null;
    }
    
    // Unsubscribe from devices listener if navigating away
    if (page !== 'devices' && STATE.devicesListenerRef) {
      STATE.devicesListenerRef();
      STATE.devicesListenerRef = null;
    }

    // Desinscrever-se dos ouvintes do admin se estiver saindo da página admin
    if (page !== 'admin') {
      pararOuvintesAdmin();
    }
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Render contents
    if (page === 'home') renderHome();
    else if (page === 'movies') renderMoviesPage();
    else if (page === 'series') renderSeriesPage();
    else if (page === 'animes') renderAnimesPage();
    else if (page === 'books') renderBooksPage();
    else if (page === 'canais') renderCanaisPage();
    else if (page === 'profiles') renderProfilesPage();
    else if (page === 'favorites') renderFavoritesPage();
    else if (page === 'admin') renderAdminDashboard();
    else if (page === 'devices') renderizarPaginaAparelhos();
    else if (page === 'rooms') {
      STATE.endedRoomsCurrentPage = 1;
      renderRoomsPage();
    }
  }

  function navigateToGenre(type, genreName) {
    const genreId = type === 'animes' ? (ANIME_GENRES[genreName] || null) : (PORTUGUESE_GENRES[genreName] || null);
    STATE.currentPage = type;
    
    // Reset page visibility
    Object.keys(DOM.pages).forEach((key) => {
      if (DOM.pages[key]) DOM.pages[key].classList.toggle('active', key === type);
    });

    // Update active nav link
    $$('.nav-link').forEach((link) => {
      link.classList.toggle('active', link.dataset.page === type);
    });

    // Mobile menu reset
    DOM.navMenu.classList.remove('open');
    DOM.menuToggle.classList.remove('active');
    document.body.classList.remove('menu-open');
    
    // Stop trailers
    stopMainHeroTrailer();
    closeDetail();
    
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Ensure footer is visible on genre pages
    if (DOM.footer) {
      DOM.footer.style.display = 'block';
    }

    // Render with genre pre-filtered
    if (type === 'movies') {
      renderMoviesPage(genreId);
      // Wait for rendering to complete, then update filter bar active button
      setTimeout(() => {
        const filterBar = DOM.moviesFilterBar;
        if (filterBar) {
          filterBar.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.genre === (genreName || 'all'));
          });
        }
      }, 50);
    } else if (type === 'series') {
      renderSeriesPage(genreId);
      // Wait for rendering to complete, then update filter bar active button
      setTimeout(() => {
        const filterBar = DOM.seriesFilterBar;
        if (filterBar) {
          filterBar.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.genre === (genreName || 'all'));
          });
        }
      }, 50);
    } else if (type === 'animes') {
      renderAnimesPage(genreId);
      setTimeout(() => {
        const filterBar = DOM.animesFilterBar;
        if (filterBar) {
          filterBar.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.genre === (genreName || 'all'));
          });
        }
      }, 50);
    }
  }

  // ---------- Toast Notifications ----------
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icons = {
      success: '✓',
      error: '✕',
      info: 'ℹ',
    };
    toast.innerHTML = `<span>${icons[type] || 'ℹ'}</span> ${message}`;
    DOM.toastContainer.appendChild(toast);
    
    setTimeout(() => {
      toast.classList.add('toast-exit');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ---------- Loading & Error Helpers ----------
  function showLoadingSkeletons(container) {
    container.innerHTML = Array.from({ length: 12 }).map(() => `
      <div class="movie-card skeleton-card" style="aspect-ratio: 2/3; background: var(--bg-card); border-radius: var(--radius-lg); position: relative; overflow: hidden; border: 1px solid var(--border);">
        <div class="skeleton" style="width: 100%; height: 100%;"></div>
      </div>
    `).join('');
  }

  function showErrorState(container, message) {
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 60px; color: var(--text-secondary);">
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color: var(--accent); margin-bottom: 16px;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        <p style="font-size: 0.95rem;">${message}</p>
      </div>
    `;
  }

  function showTMDBSetupMessage() {
    DOM.homeContent.innerHTML = `
      <div class="no-results" style="padding: 100px 20px; max-width: 600px; margin: 0 auto; text-align: center;">
        <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="color: var(--accent); margin-bottom: 24px;"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
        <h2 style="font-size: 1.8rem; margin-bottom: 12px; font-weight: 800;">Erro de Conexão</h2>
        <p style="color: var(--text-secondary); margin-bottom: 24px; line-height: 1.6;">
          Não foi possível conectar ao catálogo do TMDB. Verifique sua conexão com a internet e tente novamente.
        </p>
        <button class="btn btn-primary" onclick="location.reload()">
          Tentar Novamente
        </button>
      </div>
    `;

    DOM.heroBackdrop.style.backgroundImage = `url('data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%221000%22 height=%22500%22><rect fill=%22%2312121a%22 width=%221000%22 height=%22500%22/></svg>')`;
    DOM.heroTitle.textContent = "Bem-vindo ao DarkFlix";
    DOM.heroDescription.textContent = "Carregando catálogo...";
    DOM.heroBadge.style.display = 'none';
    DOM.heroMeta.style.display = 'none';
    DOM.heroGenres.style.display = 'none';
    DOM.heroWatchBtn.style.display = 'none';
    DOM.heroInfoBtn.style.display = 'none';
  }

  // ---------- Card HTML Helper ----------
  function getNetflixBadgesHTML(item, index, mediaType, hasProgress) {
    let badgesHTML = '';
    
    // 1. Selo TOP 10 (Canto Superior Direito)
    const isTop10 = (item.vote_average >= 8.2 && item.popularity > 50) || (index < 3 && item.popularity > 100);
    if (isTop10) {
      badgesHTML += `
        <div class="netflix-badge-top10">
          <span class="top">TOP</span>
          <span class="num">10</span>
        </div>
      `;
    }
    
    // Se o item tem progresso (como os da seção Continuar Assistindo), ocultamos
    // o badge de status inferior para não sobrepor o indicador de temporada/episódio (T1:E1) ou barra vermelha.
    if (hasProgress) {
      return badgesHTML;
    }
    
    // 2. Badge de Status (Novidade/Temporada/etc.) no canto inferior
    const dateStr = item.release_date || item.first_air_date || '';
    const year = parseInt(dateStr.substring(0, 4)) || 0;
    const recentThresholdYear = new Date().getFullYear() - 1;
    
    let statusText = '';
    if (year >= recentThresholdYear) {
      if (mediaType === 'tv') {
        statusText = (item.id % 2 === 0) ? 'Nova temporada' : 'Novo episódio';
      } else {
        statusText = (item.id % 2 === 0) ? 'Novidade' : 'Assista já';
      }
    }
    
    if (statusText) {
      badgesHTML += `
        <div class="netflix-badge-status">${statusText}</div>
      `;
    }
    
    return badgesHTML;
  }

  function createCardHTML(item, index, defaultMediaType = 'movie') {
    const title = item.title || item.name || 'Sem Título';
    const mediaType = item.media_type || defaultMediaType;
    const rating = item.vote_average ? item.vote_average.toFixed(1) : 'N/A';
    const year = (item.release_date || item.first_air_date || '').substring(0, 4) || 'N/A';

    const posterSrc = item.poster_path 
      ? `https://image.tmdb.org/t/p/w342${item.poster_path}` 
      : 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%22450%22><rect fill=%22%2312121a%22 width=%22300%22 height=%22450%22/><text fill=%22%236a6a7a%22 font-family=%22sans-serif%22 font-size=%2216%22 x=%22150%22 y=%22225%22 text-anchor=%22middle%22>Sem Poster</text></svg>';

    const typeLabel = mediaType === 'movie' ? 'Filme' : 'Série';

    // Watch progress indicator from synced STATE.inProgress
    const prog = STATE.inProgress.find(x => Number(x.id) === Number(item.id));
    let progressIndicatorHTML = '';

    if (prog) {
      if (mediaType === 'movie' && prog.percent) {
        progressIndicatorHTML = `
          <div class="card-progress-bar" style="position: absolute; bottom: 0; left: 0; right: 0; height: 4px; background: rgba(255, 255, 255, 0.3); z-index: 5;">
            <div style="height: 100%; width: ${prog.percent}%; background: var(--accent); transition: width 0.3s ease;"></div>
          </div>
        `;
      } else if (prog.season) {
        progressIndicatorHTML = `
          <div style="position: absolute; bottom: 0; left: 0; right: 0; background: rgba(229, 9, 20, 0.9); padding: 3px 8px; font-size: 0.65rem; color: white; text-align: right; font-weight: 700; z-index: 5; border-bottom-left-radius: var(--radius-sm); border-bottom-right-radius: var(--radius-sm);">
            T${prog.season}:E${prog.episode}
          </div>
        `;
      }
    }

    const netflixBadgesHTML = getNetflixBadgesHTML(item, index, mediaType, !!prog);

    return `
      <div class="movie-card" data-id="${item.id}" data-type="${mediaType}" style="animation-delay: ${index * 0.05}s">
        <img class="movie-card-poster" src="${posterSrc}" alt="${title}" loading="lazy"
             onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%22450%22><rect fill=%22%2312121a%22 width=%22300%22 height=%22450%22/><text fill=%22%236a6a7a%22 font-family=%22sans-serif%22 font-size=%2216%22 x=%22150%22 y=%22225%22 text-anchor=%22middle%22>Sem Imagem</text></svg>'">
        ${netflixBadgesHTML}
        <div class="movie-card-overlay">
          <div class="movie-card-play">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          </div>
        </div>
        <div class="movie-card-info">
          <h3 class="movie-card-title">${title}</h3>
          <div class="movie-card-meta">
            <span class="card-rating">★ ${rating}</span>
            <span>${year}</span>
            <span>${typeLabel}</span>
          </div>
        </div>
        ${progressIndicatorHTML}
      </div>
    `;
  }

  function buildTop10Section(title, items, mediaType) {
    if (!items || items.length === 0) return '';
    const cleanItems = items.filter(isItemClean).slice(0, 10);
    if (cleanItems.length === 0) return '';
    
    return `
      <section class="section top10-section">
        <div class="section-header">
          <h2 class="section-title">${title}</h2>
        </div>
        <div class="movies-row top10-row">
          ${cleanItems.map((item, i) => {
            const rank = i + 1;
            const cardHTML = createCardHTML(item, i, mediaType);
            return `
              <div class="top10-wrapper">
                <div class="top10-number-container">
                  <span class="top10-number">${rank}</span>
                </div>
                ${cardHTML}
              </div>
            `;
          }).join('')}
        </div>
      </section>
    `;
  }

  function attachCardEvents(container) {
    if (!container) return;
    container.querySelectorAll('.movie-card').forEach((card) => {
      card.addEventListener('click', async (e) => {
        // Se for um card de livro/HQ, abrir o leitor de livros imediatamente
        const bookId = card.dataset.bookId || card.getAttribute('data-book-id');
        if (bookId || card.classList.contains('book-card') || card.dataset.type === 'book') {
          e.preventDefault();
          e.stopPropagation();
          const targetId = bookId || card.dataset.id;
          const book = DEFAULT_BOOKS.find(b => String(b.id) === String(targetId));
          if (book) {
            openBookReader(book);
          }
          return;
        }

        const rawId = card.dataset.id;
        const type = card.dataset.type || 'movie';
        const isNumericId = !isNaN(Number(rawId));
        const idNum = isNumericId ? Number(rawId) : rawId;

        try {
          showToast('Carregando detalhes...', 'info');
          let details = null;

          if (isNumericId) {
            try {
              const res = await tmdbFetch(`/${type}/${idNum}`);
              if (res && !res.status_code && (res.title || res.name)) {
                details = res;
                details.media_type = type;
              }
            } catch (err) {
              console.warn(`TMDB fetch para ID ${idNum} falhou, tentando fallback local.`, err);
            }
          }

          // Fallback para DEFAULT_MOVIES (banco de dados local)
          if (!details && typeof DEFAULT_MOVIES !== 'undefined') {
            const localItem = DEFAULT_MOVIES.find(m => String(m.id) === String(rawId) || Number(m.id) === Number(rawId));
            if (localItem) {
              details = {
                id: localItem.id,
                title: localItem.title,
                name: localItem.title,
                media_type: localItem.type === 'series' ? 'tv' : 'movie',
                overview: localItem.description,
                vote_average: localItem.rating,
                release_date: `${localItem.year || 2024}-01-01`,
                poster_path: localItem.poster ? localItem.poster.replace('https://image.tmdb.org/t/p/w500', '') : '',
                backdrop_path: localItem.backdrop ? localItem.backdrop.replace('https://image.tmdb.org/t/p/original', '') : '',
                genres: localItem.genres ? localItem.genres.map(g => ({ name: g })) : []
              };
            }
          }

          // Fallback específico para Elize: Sombras de uma Mulher (128456)
          if (!details && (idNum === 128456 || String(rawId) === '128456')) {
            details = {
              id: 128456,
              title: "Elize: Sombras de uma Mulher",
              name: "Elize: Sombras de uma Mulher",
              media_type: "movie",
              overview: "O documentário revela os bastidores, segredos e desdobramentos do crime que chocaria o Brasil, trazendo uma perspectiva profunda sobre o caso de Elize Matsunaga.",
              vote_average: 8.2,
              release_date: "2021-07-08",
              poster_path: "/vLg51aN7ZndG4i7mR7i1t5e2n0i.jpg",
              backdrop_path: "/j9X2o7mR7i1t5e2n0ivLg51aN7Z.jpg",
              genres: [{ name: "Documentário" }, { name: "Crime" }, { name: "Drama" }]
            };
          }

          if (details) {
            openDetail(details);
          } else {
            showToast('Erro ao carregar os detalhes do título.', 'error');
          }
        } catch (err) {
          console.error("Erro ao carregar detalhes:", err);
          showToast('Erro ao carregar os detalhes do título.', 'error');
        }
      });
    });
  }

  // ---------- Render Home ----------
  async function renderHome() {
    if (!STATE.tmdbApiKey) {
      showTMDBSetupMessage();
      return;
    }

    showLoadingSkeletons(DOM.homeContent);

    try {
      // Categorias por gênero de FILMES
      const homeCategories = [
        { title: 'Terror e Suspense', id: '27,53' },
        { title: 'Comédias', id: '35' },
        { title: 'Ação e Aventura', id: '28,12' },
        { title: 'Românticos', id: '10749' },
        { title: 'Para Toda a Família', id: '10751' },
        { title: 'Dramas', id: '18' },
        { title: 'Animação', id: '16' },
        { title: 'Ficção Científica', id: '878' },
        { title: 'Infantil', id: '16,10751' },
        { title: 'Filmes de Guerra', id: '10752' },
        { title: 'Faroeste', id: '37' },
        { title: 'Música e Musicais', id: '10402' },
        { title: 'Mistérios', id: '9648' },
        { title: 'Históricos', id: '36' },
        { title: 'Documentários', id: '99' },
        { title: 'Crime', id: '80' },
        { title: 'Fantasia', id: '14' },
        { title: 'Thrillers Psicológicos', id: '53,9648' },
        { title: 'Cinema Independente', id: '18,10770' }
      ];

      // Categorias por gênero de SÉRIES
      const seriesCategories = [
        { title: 'Séries de Drama', id: '18' },
        { title: 'Séries de Comédia', id: '35' },
        { title: 'Séries de Ação e Aventura', id: '10759' },
        { title: 'Séries de Crime', id: '80' },
        { title: 'Séries de Ficção Científica e Fantasia', id: '10765' },
        { title: 'Séries de Mistério', id: '9648' },
        { title: 'Séries de Animação', id: '16' },
        { title: 'Séries Documentários', id: '99' },
        { title: 'Séries de Romance', id: '10749' },
        { title: 'Séries de Terror', id: '27' },
        { title: 'Reality Shows', id: '10764' },
        { title: 'Séries de Guerra e Política', id: '10768' }
      ];

      const todayIso = new Date().toISOString().slice(0, 10);
      const recentStartDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      const recentCatalogStart = `${new Date().getFullYear() - 2}-01-01`;

      // Rankings reais em alta no Brasil (Atualizado automaticamente via GitHub Actions + TMDB BR)
      // <AUTO_STREAMING_HITS_START>
      const CURATED_STREAMING_HITS = {
        netflix: [
          { type: 'tv', id: 64840 }, // Signal
          { type: 'tv', id: 291507 }, // O Corpo
          { type: 'tv', id: 224021 }, // Os Assassinatos de Åre
          { type: 'tv', id: 82596 }, // Emily em Paris
          { type: 'movie', id: 940009 }, // Ray Gunn
          { type: 'movie', id: 1457866 }, // As Novas Desventuras de Cliff Booth
          { type: 'tv', id: 256726 }, // O Espetáculo Vai Começar
          { type: 'tv', id: 302987 }, // Presente
          { type: 'tv', id: 336108 }, // Rauls
          { type: 'tv', id: 274660 }, // Melodia de Amor
          { type: 'tv', id: 294607 }, // Trinity
          { type: 'tv', id: 326247 }, // Fool Night
          { type: 'movie', id: 1620334 }, // Dando o Troco
          { type: 'movie', id: 1623160 }, // Em Nome de Outro
          { type: 'movie', id: 1322273 }, // ఆకాశం లో ఒక తార
          { type: 'tv', id: 335981 }, // O Cinema por Philomena Cunk
          { type: 'tv', id: 283428 }, // Parede de Gelo
          { type: 'movie', id: 1579433 } // Missão Cruzada 2
        ],
        hbomax: [
          { type: 'tv', id: 224377 }, // Harry Potter
          { type: 'tv', id: 250307 }, // The Pitt
          { type: 'movie', id: 969681 }, // Homem-Aranha: Um Novo Dia
          { type: 'movie', id: 1423191 }, // Resident Evil
          { type: 'tv', id: 341164 }, // Oobah Butler: Trapaças por um Futuro Melhor
          { type: 'tv', id: 228696 }, // Karters
          { type: 'tv', id: 328128 }, // Seveso: Veneno no Ar
          { type: 'tv', id: 343376 }, // Entre Fãs - Com Tiago Abravanel
          { type: 'tv', id: 335251 }, // Os Segelström: A Arte da Enganação
          { type: 'movie', id: 1883281 }, // Harry Potter e a Pedra Filosofal: Lareira de Natal
          { type: 'movie', id: 1101383 }, // O Fim da Rua
          { type: 'tv', id: 95350 }, // Lanternas
          { type: 'tv', id: 312359 }, // Dragon Ball Super: Beerus
          { type: 'tv', id: 224372 }, // O Cavaleiro dos Sete Reinos
          { type: 'movie', id: 1560520 }, // Batman: A Queda do Morcego - Parte 1
          { type: 'movie', id: 1311031 }, // Demon Slayer: Kimetsu no Yaiba Castelo Infinito
          { type: 'movie', id: 1081003 }, // Supergirl
          { type: 'movie', id: 1061474 } // Superman
        ],
        disney: [
          { type: 'tv', id: 456 }, // Os Simpsons
          { type: 'tv', id: 213375 }, // VisionQuest
          { type: 'tv', id: 30984 }, // Bleach
          { type: 'tv', id: 343816 }, // Animais Excêntricos
          { type: 'tv', id: 288120 }, // O Jogo de Viena
          { type: 'tv', id: 345210 }, // Violência Excessiva: O Que Aconteceu com Todd Stermer?
          { type: 'movie', id: 1084244 }, // Toy Story 5
          { type: 'tv', id: 262259 }, // WANDANCE
          { type: 'movie', id: 1083381 }, // Backrooms: Um Não-Lugar
          { type: 'movie', id: 617126 }, // Quarteto Fantástico: Primeiros Passos
          { type: 'tv', id: 312359 }, // Dragon Ball Super: Beerus
          { type: 'tv', id: 284838 }, // 9-1-1: Nashville
          { type: 'tv', id: 279246 }, // A Imperatriz Se Casou Novamente
          { type: 'tv', id: 295778 }, // Scrubs
          { type: 'movie', id: 83533 }, // Avatar: Fogo e Cinzas
          { type: 'movie', id: 1084242 }, // Zootopia 2
          { type: 'movie', id: 1311031 }, // Demon Slayer: Kimetsu no Yaiba Castelo Infinito
          { type: 'movie', id: 1327819 } // Cara de Um, Focinho de Outro
        ],
        prime: [
          { type: 'tv', id: 64840 }, // Signal
          { type: 'movie', id: 1339713 }, // Obsessão
          { type: 'movie', id: 687163 }, // Devoradores de Estrelas
          { type: 'tv', id: 258862 }, // Joia Sagrada
          { type: 'tv', id: 171802 }, // Blade Runner 2099
          { type: 'tv', id: 310209 }, // Nove às Seis
          { type: 'tv', id: 345397 }, // Un equipo llamado España: Campeones del mundo 2026
          { type: 'tv', id: 314131 }, // Melania - A Série
          { type: 'tv', id: 338549 }, // Mascarade
          { type: 'movie', id: 755898 }, // A Guerra dos Mundos
          { type: 'movie', id: 1275779 }, // Dia D
          { type: 'tv', id: 273240 }, // Off Campus: Amores Improváveis
          { type: 'movie', id: 936075 }, // Michael
          { type: 'movie', id: 1883281 }, // Harry Potter e a Pedra Filosofal: Lareira de Natal
          { type: 'tv', id: 253811 }, // Tougen Anki
          { type: 'movie', id: 1137888 }, // Missão Resgate de Natal
          { type: 'tv', id: 303745 }, // Amor Disfarçado
          { type: 'movie', id: 1283515 } // Verity
        ],
        globoplay: [
          { type: 'tv', id: 124364 }, // Origem
          { type: 'tv', id: 343829 }, // Sócrates Brasileiro
          { type: 'tv', id: 343828 }, // Ganhei Um Amor de Natal
          { type: 'tv', id: 340624 }, // Ayô
          { type: 'tv', id: 338402 }, // Sábado à Noite
          { type: 'tv', id: 270572 }, // O Senhor das Moscas
          { type: 'tv', id: 306956 }, // Quem Ama Cuida
          { type: 'movie', id: 1246049 }, // Drácula - Uma História de Amor Eterno
          { type: 'tv', id: 289996 }, // Três Graças
          { type: 'tv', id: 284558 }, // Kill Jackie: Acerto de Contas
          { type: 'movie', id: 1822888 }, // The Chosen: Os Três Reis
          { type: 'tv', id: 301557 }, // A Nobreza do Amor
          { type: 'tv', id: 312650 }, // Por Você
          { type: 'tv', id: 328440 }, // Lá na Minha Terra
          { type: 'tv', id: 301174 }, // Coração Acelerado
          { type: 'tv', id: 318555 }, // Loquinha
          { type: 'tv', id: 221901 }, // Reencarne
          { type: 'tv', id: 336716 } // Delegado
        ]
      };
      // <AUTO_STREAMING_HITS_END>

      async function fetchCuratedHits(entries = []) {
        const results = await Promise.all(
          entries.map(({ type, id }) =>
            tmdbFetch(`/${type}/${id}`)
              .then(d => (d && d.id ? { ...d, media_type: type, _curatedHit: true } : null))
              .catch(() => null),
          ),
        );
        return results.filter(Boolean);
      }

      // Helper para combinar hits curados + Séries/Filmes recentes do streaming sem duplicar
      function mergeStreamingItems(tvList = [], movieList = [], curatedFirst = []) {
        const seen = new Set();
        const combined = [];
        for (const item of curatedFirst) {
          if (!item || !item.id) continue;
          const type = item.media_type || (item.title ? 'movie' : 'tv');
          const key = `${type}_${item.id}`;
          if (seen.has(key)) continue;
          seen.add(key);
          combined.push({ ...item, media_type: type, _curatedHit: true });
        }
        const recentExtras = [];
        for (const item of tvList) {
          if (!item || !item.id) continue;
          const key = `tv_${item.id}`;
          if (seen.has(key)) continue;
          seen.add(key);
          recentExtras.push({ ...item, media_type: 'tv' });
        }
        for (const item of movieList) {
          if (!item || !item.id) continue;
          const key = `movie_${item.id}`;
          if (seen.has(key)) continue;
          seen.add(key);
          recentExtras.push({ ...item, media_type: 'movie' });
        }
        recentExtras.sort((a, b) => (Number(b.popularity) || 0) - (Number(a.popularity) || 0));
        return [...combined, ...recentExtras];
      }

      // Phase 1: Critical Requests - carrega destaques reais em alta, lançamentos e principais streamings no topo
      const criticalRequests = [
        tmdbFetch('/movie/now_playing').catch(() => ({ results: [] })),                                                           // 0
        tmdbFetch('/trending/all/day').catch(() => ({ results: [] })),                                                            // 1
        tmdbFetch('/trending/movie/week').catch(() => ({ results: [] })),                                                         // 2
        tmdbFetch('/trending/tv/week').catch(() => ({ results: [] })),                                                            // 3
        tmdbFetch('/trending/tv/day').catch(() => ({ results: [] })),                                                             // 4
        // Lançamentos novos (séries e filmes recentes — sem travar por vote_count para incluir estreias recentes)
        tmdbFetch('/discover/tv', {
          sort_by: 'popularity.desc',
          'first_air_date.gte': recentStartDate,
          'first_air_date.lte': todayIso
        }).catch(() => ({ results: [] })),                                                                                        // 5
        // Netflix (BR) recentes — Séries + Filmes + Desenhos
        tmdbFetch('/discover/tv', { with_watch_providers: '8', watch_region: 'BR', 'first_air_date.gte': recentCatalogStart, sort_by: 'popularity.desc' }).catch(() => ({ results: [] })),    // 6
        tmdbFetch('/discover/movie', { with_watch_providers: '8', watch_region: 'BR', 'primary_release_date.gte': recentCatalogStart, sort_by: 'popularity.desc' }).catch(() => ({ results: [] })), // 7
        // HBO / Max (BR) recentes — Séries + Filmes + Desenhos
        tmdbFetch('/discover/tv', { with_watch_providers: '1899|384', watch_region: 'BR', 'first_air_date.gte': recentCatalogStart, sort_by: 'popularity.desc' }).catch(() => ({ results: [] })),    // 8
        tmdbFetch('/discover/movie', { with_watch_providers: '1899|384', watch_region: 'BR', 'primary_release_date.gte': recentCatalogStart, sort_by: 'popularity.desc' }).catch(() => ({ results: [] })), // 9
        // Prime Video (BR) recentes — Séries + Filmes
        tmdbFetch('/discover/tv', { with_watch_providers: '119', watch_region: 'BR', 'first_air_date.gte': recentCatalogStart, sort_by: 'popularity.desc' }).catch(() => ({ results: [] })),    // 10
        tmdbFetch('/discover/movie', { with_watch_providers: '119', watch_region: 'BR', 'primary_release_date.gte': recentCatalogStart, sort_by: 'popularity.desc' }).catch(() => ({ results: [] })), // 11
        // Disney+ (BR) recentes — Séries + Filmes + Desenhos
        tmdbFetch('/discover/tv', { with_watch_providers: '337', watch_region: 'BR', 'first_air_date.gte': recentCatalogStart, sort_by: 'popularity.desc' }).catch(() => ({ results: [] })),    // 12
        tmdbFetch('/discover/movie', { with_watch_providers: '337', watch_region: 'BR', 'primary_release_date.gte': recentCatalogStart, sort_by: 'popularity.desc' }).catch(() => ({ results: [] })), // 13
        // Desenhos & Animações em Alta (Séries + Filmes)
        tmdbFetch('/discover/tv', { with_genres: '16', sort_by: 'popularity.desc' }).catch(() => ({ results: [] })),              // 14
        tmdbFetch('/discover/movie', { with_genres: '16', sort_by: 'popularity.desc' }).catch(() => ({ results: [] })),           // 15
        tmdbFetch('/movie/popular').catch(() => ({ results: [] })),                                                               // 16
        fetchCuratedHits(CURATED_STREAMING_HITS.netflix),                                                                         // 17
        fetchCuratedHits(CURATED_STREAMING_HITS.hbomax),                                                                          // 18
        fetchCuratedHits(CURATED_STREAMING_HITS.prime),                                                                           // 19
        fetchCuratedHits(CURATED_STREAMING_HITS.disney),                                                                          // 20
        // Globoplay (BR) — Séries, Novelas & Filmes
        tmdbFetch('/discover/tv', { with_watch_providers: '307', watch_region: 'BR', 'first_air_date.gte': recentCatalogStart, sort_by: 'popularity.desc' }).catch(() => ({ results: [] })),    // 21
        tmdbFetch('/discover/movie', { with_watch_providers: '307', watch_region: 'BR', 'primary_release_date.gte': recentCatalogStart, sort_by: 'popularity.desc' }).catch(() => ({ results: [] })), // 22
        fetchCuratedHits(CURATED_STREAMING_HITS.globoplay)                                                                        // 23
      ];

      const responses = await Promise.all(criticalRequests);

      const nowPlayingAll = responses[0].results || [];
      const trendingAllDay = (responses[1].results || []).filter(x => x.media_type === 'movie' || x.media_type === 'tv');
      const trendingMovies = responses[2];
      const trendingSeries = responses[3];
      const trendingSeriesDay = responses[4];
      const newSeriesRecent = responses[5].results || [];

      const netflixTrending = mergeStreamingItems(responses[6].results, responses[7].results, responses[17]);
      const hboMaxTrending = mergeStreamingItems(responses[8].results, responses[9].results, responses[18]);
      const primeTrending = mergeStreamingItems(responses[10].results, responses[11].results, responses[19]);
      const disneyTrending = mergeStreamingItems(responses[12].results, responses[13].results, responses[20]);
      const globoplayTrending = mergeStreamingItems(responses[21].results, responses[22].results, responses[23]);
      const animationsTrending = mergeStreamingItems(responses[14].results, responses[15].results);
      const popularAll = responses[16].results || [];
      const recentCuratedLaunches = [...responses[17].slice(0, 6), ...responses[18].slice(0, 3)];
      const newReleasesMixed = mergeStreamingItems(newSeriesRecent, nowPlayingAll, recentCuratedLaunches);

      // Garantir que "O Mentalista" (Série #1) esteja no Top 10 Séries
      try {
        const mentalistRes = await tmdbFetch('/tv/5920').catch(() => null);

        const mentalistObj = mentalistRes || {
          id: 5920,
          media_type: 'tv',
          name: "O Mentalista",
          title: "O Mentalista",
          original_name: "The Mentalist",
          overview: "Patrick Jane é um consultor independente da CBI que usa suas habilidades incríveis de observação para resolver crimes.",
          poster_path: "/ac9nL3r7sB1vW3k0v5X.jpg",
          backdrop_path: "/w5Xv3k0v5Xac9nL3r7sB1.jpg",
          vote_average: 8.4,
          first_air_date: "2008-09-23",
          popularity: 999
        };
        mentalistObj.media_type = 'tv';
        mentalistObj.name = "O Mentalista";
        mentalistObj.title = "O Mentalista";
        mentalistObj.popularity = 999;
        if (!mentalistObj.poster_path) mentalistObj.poster_path = "/ac9nL3r7sB1vW3k0v5X.jpg";
        if (!mentalistObj.backdrop_path) mentalistObj.backdrop_path = "/w5Xv3k0v5Xac9nL3r7sB1.jpg";

        if (trendingSeries && trendingSeries.results) {
          trendingSeries.results = trendingSeries.results.filter(x => Number(x.id) !== 5920);
          trendingSeries.results.unshift(mentalistObj);
        }

        if (trendingSeriesDay && trendingSeriesDay.results) {
          trendingSeriesDay.results = trendingSeriesDay.results.filter(x => Number(x.id) !== 5920);
          trendingSeriesDay.results.unshift(mentalistObj);
        }
      } catch (e) {
        console.warn("Erro ao carregar O Mentalista:", e);
      }

      // Destaque principal no topo: prioriza o que está em alta agora (séries/filmes/streamings)
      const heroCandidates = [...trendingAllDay, ...netflixTrending.slice(0, 5), ...hboMaxTrending.slice(0, 5)];
      const heroItem = await selectDailyFeaturedItem(nowPlayingAll, trendingSeries.results, heroCandidates);
      renderHero(heroItem || trendingAllDay.find(isItemClean) || trendingMovies.results.find(isItemClean) || trendingMovies.results[0]);

      let html = '';

      // Helper para gerar seção
      function buildSection(title, items, mediaType) {
        if (!items || items.length === 0) return '';
        const cleanItems = items.filter(isItemClean);
        if (cleanItems.length === 0) return '';
        return `
          <section class="section">
            <div class="section-header">
              <h2 class="section-title">${title}</h2>
            </div>
            <div class="movies-row">
              ${cleanItems.map((item, i) => createCardHTML(item, i, mediaType)).join('')}
            </div>
          </section>
        `;
      }

      // ======= CONTINUE ASSISTINDO =======
      let inProgressList = STATE.inProgress;
      
      // Asynchronously repair missing metadata in history (WITHOUT blocking the main render!)
      (async () => {
        let repairedAny = false;
        for (let i = 0; i < inProgressList.length; i++) {
          const item = inProgressList[i];
          if (!item.poster_path && item.id) {
            try {
              const details = await tmdbFetch(`/${item.media_type || 'movie'}/${item.id}`);
              if (details && details.poster_path) {
                item.poster_path = details.poster_path;
                item.backdrop_path = item.backdrop_path || details.backdrop_path;
                item.title = details.title || details.name || item.title;
                item.name = details.name || details.title || item.name;
                item.vote_average = details.vote_average || item.vote_average;
                item.release_date = details.release_date || details.first_air_date || item.release_date;
                item.first_air_date = details.first_air_date || details.release_date || item.first_air_date;
                
                if (STATE.currentUser && STATE.currentProfile) {
                  await set(ref(db, `users/${STATE.currentUser.uid}/profiles/${STATE.currentProfile.id}/in_progress/${item.id}`), item);
                }
                repairedAny = true;
              }
            } catch (e) {
              console.warn(`Erro reparando metadados do item ${item.id}`, e);
            }
          }
        }
      })();

      html += `
        <section class="section section-continue-watching">
          <div class="section-header">
            <h2 class="section-title">▶ Continuar Assistindo</h2>
            ${inProgressList.length > 0 ? '<button class="btn-clear-history" id="btn-clear-history">Limpar Histórico</button>' : ''}
          </div>
          <div class="movies-row">
            ${inProgressList.length > 0 ? 
              inProgressList.map((item, i) => createCardHTML(item, i, item.media_type || 'movie')).join('') :
              `<div class="empty-continue-watching" style="grid-column: 1 / -1; width: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 40px 20px; background: rgba(255, 255, 255, 0.02); border: 1px dashed rgba(255, 255, 255, 0.1); border-radius: var(--radius-lg); text-align: center; gap: 12px; min-height: 150px; margin-bottom: 20px;">
                <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="margin-bottom: 4px;"><circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/></svg>
                <div style="font-size: 0.95rem; font-weight: 600; color: var(--text-primary);">Nenhum título em andamento</div>
                <div style="font-size: 0.82rem; color: var(--text-secondary); max-width: 320px;">Os filmes e séries que você começar a assistir aparecerão aqui para você continuar de onde parou.</div>
              </div>`
            }
          </div>
        </section>
      `;

      // 1. Em Alta Hoje (Séries, Filmes e Animações — estilo início da Netflix)
      html += buildSection('🔥 Em Alta Hoje no DarkFlix', trendingAllDay, 'movie');

      // 2. Acabaram de Sair (Séries Novas e Lançamentos de Filmes)
      html += buildSection('🆕 Lançamentos & Séries Novas', newReleasesMixed, 'tv');

      // 3. Em Alta na Netflix (Séries, Filmes & Desenhos)
      html += buildSection('Em Alta na Netflix', netflixTrending, 'tv');

      // 4. Em Alta na HBO / Max (Séries, Filmes & Animações)
      html += buildSection('Em Alta na HBO / Max', hboMaxTrending, 'tv');

      // 5. Top 10 Séries em Alta
      html += buildTop10Section('Top 10 Séries em Alta Hoje', trendingSeriesDay.results, 'tv');

      // 6. Top 10 Filmes em Alta
      html += buildTop10Section('Top 10 Filmes no DarkFlix', trendingMovies.results, 'movie');

      // 7. Minha Lista
      if (STATE.favorites.length > 0) {
        html += buildSection('Minha Lista', STATE.favorites, 'movie');
      }

      // 8. Em Alta no Prime Video
      html += buildSection('Em Alta no Prime Video', primeTrending, 'tv');

      // 9. Em Alta no Disney+
      html += buildSection('Em Alta no Disney+', disneyTrending, 'tv');

      // 10. Em Alta no Globoplay
      html += buildSection('Em Alta no Globoplay', globoplayTrending, 'tv');

      // 10. Desenhos & Animações em Alta
      html += buildSection('Desenhos & Animações em Alta', animationsTrending, 'tv');

      // 11. Lançamentos no Cinema
      html += buildSection('Lançamentos no Cinema', nowPlayingAll, 'movie');

      // 12. Séries Populares da Semana
      html += buildSection('Séries em Destaque da Semana', trendingSeries.results, 'tv');

      // 13. Filmes Populares Agora
      html += buildSection('Filmes Populares Agora', popularAll, 'movie');

      // Placeholder for Phase 2 deferred categories with premium animation spinner
      html += `
        <div id="home-deferred-content">
          <div style="grid-column: 1 / -1; text-align: center; padding: 50px 20px; color: var(--text-secondary);">
            <div style="margin: 0 auto 16px; width: 32px; height: 32px; border: 3px solid var(--accent-soft); border-top-color: var(--accent); border-radius: 50%; animation: spin 0.8s linear infinite; box-shadow: 0 0 10px var(--accent-glow);"></div>
            <span style="font-family: 'Montserrat', sans-serif; font-size: 0.9rem; font-weight: 600; letter-spacing: 0.5px;">Carregando mais categorias...</span>
          </div>
        </div>
      `;

      DOM.homeContent.innerHTML = html || `
        <div class="no-results">
          <h3>Nenhum conteúdo carregado</h3>
          <p>Verifique sua chave ou tente novamente mais tarde.</p>
        </div>
      `;

      attachCardEvents(DOM.homeContent);

      // Bind "Limpar Histórico" button
      const clearBtn = document.getElementById('btn-clear-history');
      if (clearBtn) {
        clearBtn.onclick = async () => {
          if (!STATE.currentUser || !STATE.currentProfile) return;
          try {
            showToast("Limpando histórico...", "info");
            await remove(ref(db, `users/${STATE.currentUser.uid}/profiles/${STATE.currentProfile.id}/in_progress`));
            STATE.inProgress = [];
            showToast('Histórico de "Continuar Assistindo" limpo!', 'info');
            renderHome();
          } catch (err) {
            console.error("Error clearing progress:", err);
          }
        };
      }

      // Phase 2: Deferred Requests (Top Rated, upcoming, series categories, movie categories, animes)
      (async () => {
        try {
          const deferredRequests = [
            tmdbFetch('/movie/top_rated').catch(() => ({ results: [] })),                      // 0
            tmdbFetch('/movie/upcoming').catch(() => ({ results: [] })),                       // 1
            tmdbFetch('/tv/top_rated').catch(() => ({ results: [] })),                         // 2
            tmdbFetch('/tv/on_the_air').catch(() => ({ results: [] })),                        // 3
            tmdbFetch('/tv/popular').catch(() => ({ results: [] })),                           // 4
            // Apple TV+ (BR)
            tmdbFetch('/discover/tv', { with_watch_providers: '350', watch_region: 'BR', sort_by: 'popularity.desc' }).catch(() => ({ results: [] })),    // 5
            tmdbFetch('/discover/movie', { with_watch_providers: '350', watch_region: 'BR', sort_by: 'popularity.desc' }).catch(() => ({ results: [] })), // 6
            // Paramount+ (BR)
            tmdbFetch('/discover/tv', { with_watch_providers: '531', watch_region: 'BR', sort_by: 'popularity.desc' }).catch(() => ({ results: [] })),    // 7
            tmdbFetch('/discover/movie', { with_watch_providers: '531', watch_region: 'BR', sort_by: 'popularity.desc' }).catch(() => ({ results: [] }))  // 8
          ];

          // Requests das categorias por gênero de FILMES
          homeCategories.forEach(cat => {
            deferredRequests.push(tmdbFetch('/discover/movie', { with_genres: cat.id, sort_by: 'popularity.desc' }).catch(() => ({ results: [] })));
          });

          // Requests das categorias por gênero de SÉRIES
          seriesCategories.forEach(cat => {
            deferredRequests.push(tmdbFetch('/discover/tv', { with_genres: cat.id, sort_by: 'popularity.desc' }).catch(() => ({ results: [] })));
          });

          // Request especial para Animes
          deferredRequests.push(tmdbFetch('/discover/tv', { with_genres: '16', with_original_language: 'ja', sort_by: 'popularity.desc' }).catch(() => ({ results: [] })));

          const defResponses = await Promise.all(deferredRequests);

          const topRated = defResponses[0];
          const upcoming = defResponses[1];
          const tvTopRated = defResponses[2];
          const tvOnTheAir = defResponses[3];
          const tvPopular = defResponses[4];
          const appleTvTrending = mergeStreamingItems(defResponses[5].results, defResponses[6].results);
          const paramountTrending = mergeStreamingItems(defResponses[7].results, defResponses[8].results);
          
          const baseDefCount = 9;
          const movieCategoryResults = defResponses.slice(baseDefCount, baseDefCount + homeCategories.length);
          const seriesCategoryResults = defResponses.slice(baseDefCount + homeCategories.length, defResponses.length - 1);
          const animeResults = defResponses[defResponses.length - 1];

          let defHtml = '';
          
          defHtml += buildSection('Em Alta no Apple TV+', appleTvTrending, 'tv');
          defHtml += buildSection('Em Alta no Paramount+', paramountTrending, 'tv');
          defHtml += buildSection('Séries no Ar Agora', tvOnTheAir.results, 'tv');
          defHtml += buildSection('Mais Bem Avaliados', topRated.results, 'movie');
          defHtml += buildSection('Próximos Lançamentos', upcoming.results, 'movie');
          defHtml += buildSection('Séries Mais Bem Avaliadas', tvTopRated.results, 'tv');
          defHtml += buildSection('Séries Populares Agora', tvPopular.results, 'tv');
          
          const animeShows = animeResults.results || [];
          defHtml += buildSection('Animes de Sucesso', animeShows, 'tv');

          seriesCategories.forEach((cat, index) => {
            const results = seriesCategoryResults[index].results || [];
            defHtml += buildSection(cat.title, results, 'tv');
          });

          homeCategories.forEach((cat, index) => {
            const Math_min_10 = movieCategoryResults[index].results || [];
            defHtml += buildSection(cat.title, Math_min_10, 'movie');
          });

          const deferredContainer = document.getElementById('home-deferred-content');
          if (deferredContainer) {
            deferredContainer.innerHTML = defHtml;
            attachCardEvents(deferredContainer);
          }
        } catch (e) {
          console.warn("Erro ao carregar categorias secundárias:", e);
          const deferredContainer = document.getElementById('home-deferred-content');
          if (deferredContainer) {
            deferredContainer.innerHTML = '';
          }
        }
      })();

    } catch (err) {
      console.error("Erro renderizando home:", err);
      showErrorState(DOM.homeContent, "Erro ao conectar-se com o TMDB API. Verifique sua conexão.");
    }
  }


  // Filtra itens obscuros, sem imagem ou com títulos contendo caracteres especiais/estranhos (ex: Hindi, Árabe)
  function isItemClean(item) {
    if (!item) return false;

    // Sempre permitir os títulos em destaque customizados
    if (Number(item.id) === 128456 || Number(item.id) === 5920) return true;

    // 1. Deve ter poster e imagem de fundo
    if (!item.poster_path || !item.backdrop_path) return false;

    // 2. Deve ter sinopse razoável (itens curados em alta passam mesmo com sinopse curta)
    if (!item._curatedHit && (!item.overview || item.overview.trim().length < 10)) return false;

    // 3. Filtro de popularidade (ignorar itens muito obscuros, exceto hits curados do Top 10 Brasil)
    if (!item._curatedHit && item.popularity && item.popularity < 15) return false;

    // 4. Bloquear títulos com caracteres não-latinos estranhos (ex: Hindi/Devanagari, Árabe, Cirílico, CJK)
    const title = item.title || item.name || '';
    const hasNonLatinScripts = /[\u0900-\u097F\u0600-\u06FF\u0400-\u04FF\u0590-\u05FF\u3000-\u9FFF\uAC00-\uD7AF]/;
    if (hasNonLatinScripts.test(title)) return false;

    return true;
  }

  // Filtro ligeiramente mais brando para a busca, não exigindo sinopse ou limite de popularidade
  function isItemCleanSearch(item) {
    if (!item) return false;
    if (!item.poster_path || !item.backdrop_path) return false;
    const title = item.title || item.name || '';
    const hasNonLatinScripts = /[\u0900-\u097F\u0600-\u06FF\u0400-\u04FF\u0590-\u05FF\u3000-\u9FFF\uAC00-\uD7AF]/;
    if (hasNonLatinScripts.test(title)) return false;
    return true;
  }

  async function fetchFeaturedItem() {
    if (!STATE.featuredId) return null;
    try {
      const details = await tmdbFetch(`/${STATE.featuredType}/${STATE.featuredId}`);
      details.media_type = STATE.featuredType;
      return details;
    } catch (e) {
      console.warn("Featured item fetch failed", e);
      return null;
    }
  }

  async function selectDailyFeaturedItem(nowPlayingMovies, trendingSeriesList, liveTrendingPool = []) {
    const candidates = [];

    // Prioriza os títulos mais quentes em alta agora (Netflix, HBO/Max, Trending do dia)
    if (liveTrendingPool && liveTrendingPool.length > 0) {
      liveTrendingPool.slice(0, 12).forEach(item => {
        if (isItemClean(item)) {
          const type = item.media_type || (item.title ? 'movie' : 'tv');
          candidates.push({ id: item.id, media_type: type, data: item });
        }
      });
    }

    // Add cinema releases (filtrados)
    if (nowPlayingMovies && nowPlayingMovies.length > 0) {
      nowPlayingMovies.slice(0, 10).forEach(item => {
        if (isItemClean(item)) {
          candidates.push({ id: item.id, media_type: 'movie', data: item });
        }
      });
    }

    // Add trending series (filtrados)
    if (trendingSeriesList && trendingSeriesList.length > 0) {
      trendingSeriesList.slice(0, 10).forEach(item => {
        if (isItemClean(item)) {
          candidates.push({ id: item.id, media_type: 'tv', data: item });
        }
      });
    }

    // Fallback se a lista estiver vazia
    if (candidates.length === 0) {
      const curatedClassics = [
        { id: 71446, media_type: 'tv' },
        { id: 66732, media_type: 'tv' },
        { id: 119051, media_type: 'tv' },
        { id: 157336, media_type: 'movie' }
      ];
      curatedClassics.forEach(item => candidates.push({ id: item.id, media_type: item.media_type }));
    }

    // Deduplicate candidates by key (media_type + id)
    const uniqueCandidates = [];
    const seen = new Set();
    candidates.forEach(item => {
      const key = `${item.media_type}_${item.id}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueCandidates.push(item);
      }
    });

    if (uniqueCandidates.length === 0) return null;

    // Use UTC date to ensure PC and mobile devices are perfectly synchronized globally
    const today = new Date();
    const dateStr = `${today.getUTCFullYear()}-${today.getUTCMonth() + 1}-${today.getUTCDate()}`;

    // Simple hash function to score candidates independently
    function hashString(str) {
      let hash = 0;
      for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
        hash = hash & hash; // Convert to 32bit integer
      }
      return hash;
    }

    // Find the candidate with the highest hash value for today
    let selected = null;
    let maxHash = -Infinity;

    uniqueCandidates.forEach(c => {
      const hashKey = `${dateStr}_${c.media_type}_${c.id}`;
      const hashVal = hashString(hashKey);
      if (hashVal > maxHash) {
        maxHash = hashVal;
        selected = c;
      }
    });

    if (!selected) return null;

    // If we already have the full data object, return it
    if (selected.data) {
      return selected.data;
    }

    // Otherwise, fetch the full details for the curated classic
    try {
      const details = await tmdbFetch(`/${selected.media_type}/${selected.id}`);
      details.media_type = selected.media_type;
      return details;
    } catch (e) {
      console.warn("Error fetching curated classic details, falling back", e);
      return nowPlayingMovies.find(isItemClean) || nowPlayingMovies[0] || null;
    }
  }

  async function renderHero(item) {
    if (!item) return;

    const title = item.title || item.name || 'Sem Título';
    const rating = item.vote_average ? item.vote_average.toFixed(1) : 'N/A';
    const year = (item.release_date || item.first_air_date || '').substring(0, 4) || 'N/A';
    const type = item.media_type || (item.title ? 'movie' : 'tv');

    const backdropUrl = item.backdrop_path 
      ? `https://image.tmdb.org/t/p/original${item.backdrop_path}` 
      : 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%221000%22 height=%22500%22><rect fill=%22%2312121a%22 width=%221000%22 height=%22500%22/></svg>';

    DOM.heroBackdrop.style.backgroundImage = `url("${backdropUrl}")`;
    DOM.heroTitle.textContent = title;
    DOM.heroRating.textContent = rating;
    DOM.heroYear.textContent = year;
    DOM.heroDuration.textContent = type === 'movie' ? 'Filme' : 'Série';

    const genreNames = item.genres 
      ? item.genres.map(g => g.name) 
      : (item.genre_ids ? item.genre_ids.map(id => GENRE_MAP[id] || '').filter(Boolean) : []);
    
    DOM.heroGenres.innerHTML = genreNames.map(g => `<span>${g}</span>`).join('');
    DOM.heroDescription.textContent = item.overview || 'Sinopse indisponível.';

    DOM.heroWatchBtn.style.display = 'inline-flex';
    DOM.heroInfoBtn.style.display = 'inline-flex';
    DOM.heroBadge.style.display = 'inline-flex';
    DOM.heroMeta.style.display = 'flex';
    DOM.heroGenres.style.display = 'flex';

    DOM.heroWatchBtn.onclick = async () => {
      try {
        showToast('Carregando detalhes...', 'info');
        const details = await tmdbFetch(`/${type}/${item.id}`);
        details.media_type = type;
        if (type === 'movie') {
          STATE.currentMovieDetail = details;
          closeDetail();
          setTimeout(() => openCinema(details.id, title, type), 300);
        } else {
          openDetail(details);
        }
      } catch (err) {
        console.error("Erro ao carregar detalhes no destaque:", err);
        showToast('Erro ao carregar o player.', 'error');
      }
    };

    DOM.heroInfoBtn.onclick = async () => {
      try {
        showToast('Carregando detalhes...', 'info');
        const details = await tmdbFetch(`/${type}/${item.id}`);
        details.media_type = type;
        openDetail(details);
      } catch (err) {
        console.error("Erro ao carregar informações no destaque:", err);
        showToast('Erro ao carregar detalhes.', 'error');
      }
    };

    // Auto-play trailer after 5 seconds
    stopMainHeroTrailer();
    STATE.heroTrailerTimeout = setTimeout(async () => {
      const trailer = await fetchTrailerUrl(item.id, type);
      if (trailer && STATE.currentPage === 'home') {
        DOM.heroTrailerIframe.src = trailer;
        DOM.heroTrailerIframe.style.display = 'block';
        DOM.heroTrailer.classList.add('active');
        STATE.heroTrailerPlaying = true;
        STATE.heroTrailerMuted = true;
        updateTrailerControlsUI('hero', true, true);
        if (DOM.heroTrailerControls) DOM.heroTrailerControls.style.display = 'flex';
      }
    }, 5000);
  }

  function stopMainHeroTrailer() {
    if (STATE.heroTrailerTimeout) {
      clearTimeout(STATE.heroTrailerTimeout);
      STATE.heroTrailerTimeout = null;
    }
    DOM.heroTrailer.classList.remove('active');
    DOM.heroTrailerIframe.src = '';
    DOM.heroTrailerIframe.style.display = 'none';
    if (DOM.heroTrailerControls) DOM.heroTrailerControls.style.display = 'none';
  }

  // ---------- Render List Pages ----------
  async function renderMoviesPage(genreId = null) {
    if (!STATE.tmdbApiKey) {
      showTMDBSetupMessage();
      return;
    }

    showLoadingSkeletons(DOM.moviesGridAll);

    // Refresh filter bar buttons
    const activeBtn = DOM.moviesFilterBar.querySelector('.filter-btn.active');
    const currentGenre = activeBtn ? activeBtn.dataset.genre : 'all';

    DOM.moviesFilterBar.innerHTML = `
      <button class="filter-btn ${currentGenre === 'all' ? 'active' : ''}" data-genre="all">Todos</button>
      ${Object.keys(PORTUGUESE_GENRES).map(name => `
        <button class="filter-btn ${currentGenre === name ? 'active' : ''}" data-genre="${name}">${name}</button>
      `).join('')}
    `;

    DOM.moviesFilterBar.querySelectorAll('.filter-btn').forEach(btn => {
      btn.onclick = () => {
        DOM.moviesFilterBar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const genre = btn.dataset.genre;
        const id = PORTUGUESE_GENRES[genre] || null;
        renderMoviesPage(id);
      };
    });

    try {
      const params = {};
      if (genreId) {
        params.with_genres = genreId;
      }

      const data = await tmdbFetch('/discover/movie', params);
      const results = data.results || [];
      const cleanResults = results.filter(isItemClean);

      if (cleanResults.length === 0) {
        DOM.moviesGridAll.innerHTML = `<div class="no-results">Nenhum filme encontrado para essa categoria.</div>`;
        return;
      }

      DOM.moviesGridAll.innerHTML = cleanResults.map((item, i) => createCardHTML(item, i, 'movie')).join('');
      attachCardEvents(DOM.moviesGridAll);

    } catch (err) {
      console.error("Erro ao carregar filmes:", err);
      showErrorState(DOM.moviesGridAll, "Erro ao conectar com o TMDB e puxar os filmes.");
    }
  }

  async function renderSeriesPage(genreId = null) {
    if (!STATE.tmdbApiKey) {
      showTMDBSetupMessage();
      return;
    }

    showLoadingSkeletons(DOM.seriesGridAll);

    // Refresh filter bar buttons
    const activeBtn = DOM.seriesFilterBar.querySelector('.filter-btn.active');
    const currentGenre = activeBtn ? activeBtn.dataset.genre : 'all';

    DOM.seriesFilterBar.innerHTML = `
      <button class="filter-btn ${currentGenre === 'all' ? 'active' : ''}" data-genre="all">Todas</button>
      ${Object.keys(PORTUGUESE_GENRES).map(name => `
        <button class="filter-btn ${currentGenre === name ? 'active' : ''}" data-genre="${name}">${name}</button>
      `).join('')}
    `;

    DOM.seriesFilterBar.querySelectorAll('.filter-btn').forEach(btn => {
      btn.onclick = () => {
        DOM.seriesFilterBar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const genre = btn.dataset.genre;
        const id = PORTUGUESE_GENRES[genre] || null;
        renderSeriesPage(id);
      };
    });

    try {
      const params = {};
      if (genreId) {
        params.with_genres = genreId;
      }

      const data = await tmdbFetch('/discover/tv', params);
      const results = data.results || [];
      const cleanResults = results.filter(isItemClean);

      if (cleanResults.length === 0) {
        DOM.seriesGridAll.innerHTML = `<div class="no-results">Nenhuma série encontrada para essa categoria.</div>`;
        return;
      }

      DOM.seriesGridAll.innerHTML = cleanResults.map((item, i) => createCardHTML(item, i, 'tv')).join('');
      attachCardEvents(DOM.seriesGridAll);

    } catch (err) {
      console.error("Erro ao carregar séries:", err);
      showErrorState(DOM.seriesGridAll, "Erro ao conectar com o TMDB e carregar as séries.");
    }
  }

  // ---------- Render Animes Page ----------
  async function renderAnimesPage(genreId = null) {
    if (!STATE.tmdbApiKey) {
      showTMDBSetupMessage();
      return;
    }

    showLoadingSkeletons(DOM.animesGridAll);

    // Refresh filter bar buttons
    const activeBtn = DOM.animesFilterBar.querySelector('.filter-btn.active');
    const currentGenre = activeBtn ? activeBtn.dataset.genre : 'all';

    DOM.animesFilterBar.innerHTML = `
      <button class="filter-btn ${currentGenre === 'all' ? 'active' : ''}" data-genre="all">Todos</button>
      ${Object.keys(ANIME_GENRES).map(name => `
        <button class="filter-btn ${currentGenre === name ? 'active' : ''}" data-genre="${name}">${name}</button>
      `).join('')}
    `;

    DOM.animesFilterBar.querySelectorAll('.filter-btn').forEach(btn => {
      btn.onclick = () => {
        DOM.animesFilterBar.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const genre = btn.dataset.genre;
        const id = ANIME_GENRES[genre] || null;
        renderAnimesPage(id);
      };
    });

    try {
      // Mapeamento de gêneros de filmes para equivalentes de TV em caso de gêneros não nativos de TV no TMDB
      let tvGenreId = genreId;
      if (genreId === 10749) { // Romance (filme) -> Drama (TV 18)
        tvGenreId = 18;
      } else if (genreId === 27) { // Terror (filme) -> Mistério (TV 9648)
        tvGenreId = 9648;
      }

      const tvParams = {
        with_genres: tvGenreId ? `16,${tvGenreId}` : '16',
        with_original_language: 'ja',
        sort_by: 'popularity.desc'
      };

      const movieParams = {
        with_genres: genreId ? `16,${genreId}` : '16',
        with_original_language: 'ja',
        sort_by: 'popularity.desc'
      };

      // Fazer buscas paralelas de séries de TV e filmes para juntar tudo na mesma página
      const [tvPage1, tvPage2, moviePage1, moviePage2] = await Promise.all([
        tmdbFetch('/discover/tv', { ...tvParams, page: 1 }),
        tmdbFetch('/discover/tv', { ...tvParams, page: 2 }),
        tmdbFetch('/discover/movie', { ...movieParams, page: 1 }),
        tmdbFetch('/discover/movie', { ...movieParams, page: 2 })
      ]);

      const tvResults = [
        ...(tvPage1.results || []),
        ...(tvPage2.results || [])
      ].map(item => ({ ...item, media_type: 'tv' }));

      const movieResults = [
        ...(moviePage1.results || []),
        ...(moviePage2.results || [])
      ].map(item => ({ ...item, media_type: 'movie' }));

      // Mesclar e ordenar os animes por popularidade (garante os mais famosos no início)
      const results = [...tvResults, ...movieResults].sort((a, b) => b.popularity - a.popularity);
      const cleanResults = results.filter(isItemClean);

      if (cleanResults.length === 0) {
        DOM.animesGridAll.innerHTML = `<div class="no-results">Nenhum anime encontrado para essa categoria.</div>`;
        return;
      }

      DOM.animesGridAll.innerHTML = cleanResults.map((item, i) => createCardHTML(item, i)).join('');
      attachCardEvents(DOM.animesGridAll);

    } catch (err) {
      console.error("Erro ao carregar animes:", err);
      showErrorState(DOM.animesGridAll, "Erro ao conectar com o TMDB e carregar os animes.");
    }
  }

  // Helper to convert Google Drive view links or PDF links to embeddable preview URLs
  function getEmbeddableReaderUrl(url) {
    if (!url) return '';
    const cleanUrl = url.trim();
    if (cleanUrl.includes('drive.google.com')) {
      const match = cleanUrl.match(/\/file\/d\/([^\/]+)/) || cleanUrl.match(/id=([^&]+)/);
      if (match && match[1]) {
        return `https://drive.google.com/file/d/${match[1]}/preview`;
      }
    }
    if (cleanUrl.toLowerCase().endsWith('.pdf') || cleanUrl.toLowerCase().includes('.pdf?')) {
      return `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(cleanUrl)}`;
    }
    return cleanUrl;
  }

  // ---------- Render Books & HQs Page ----------
  function renderBooksPage(selectedCategory = 'Todos', selectedPublisher = null) {
    const grid = document.getElementById('books-grid-all') || DOM.booksGridAll;
    const filterBar = document.getElementById('books-filter-bar') || DOM.booksFilterBar;
    const searchInput = document.getElementById('books-search-input');
    const publisherCarousel = document.getElementById('publisher-carousel');
    if (!grid || !filterBar) return;

    if (selectedPublisher !== null) {
      STATE.selectedPublisher = selectedPublisher;
    }
    const currentPublisher = STATE.selectedPublisher || 'all';

    // Highlight active publisher card
    if (publisherCarousel) {
      publisherCarousel.querySelectorAll('.publisher-card').forEach(card => {
        const pub = card.getAttribute('data-publisher');
        if (pub === currentPublisher) {
          card.classList.add('active');
        } else {
          card.classList.remove('active');
        }
      });
    }

    // Attach click events & scroll buttons to publisher carousel
    if (publisherCarousel && !publisherCarousel.dataset.bound) {
      publisherCarousel.dataset.bound = "true";
      
      let isMoved = false;
      let startX = 0;

      publisherCarousel.querySelectorAll('.publisher-card').forEach(card => {
        card.addEventListener('touchstart', (e) => {
          if (e.touches.length === 1) {
            startX = e.touches[0].clientX;
            isMoved = false;
          }
        }, { passive: true });

        card.addEventListener('touchmove', (e) => {
          if (e.touches.length === 1) {
            const diffX = Math.abs(e.touches[0].clientX - startX);
            if (diffX > 6) {
              isMoved = true;
            }
          }
        }, { passive: true });

        card.addEventListener('click', (e) => {
          if (isMoved) {
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          const pub = card.getAttribute('data-publisher');
          STATE.selectedPublisher = pub;
          renderBooksPage(selectedCategory, pub);
        });
      });

      const leftBtn = document.getElementById('publisher-scroll-left');
      const rightBtn = document.getElementById('publisher-scroll-right');

      if (leftBtn) {
        leftBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          publisherCarousel.scrollBy({ left: -180, behavior: 'smooth' });
        };
      }
      if (rightBtn) {
        rightBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          publisherCarousel.scrollBy({ left: 180, behavior: 'smooth' });
        };
      }
    }

    // Render filter bar with BOOK_GENRES
    filterBar.innerHTML = BOOK_GENRES.map(genre => `
      <button class="filter-btn ${genre === selectedCategory ? 'active' : ''}" data-genre="${genre}">
        ${genre === 'Todos' ? '📚 Todos os Livros e HQs' : genre}
      </button>
    `).join('');

    filterBar.querySelectorAll('.filter-btn').forEach(btn => {
      btn.onclick = () => {
        const cat = btn.getAttribute('data-genre');
        renderBooksPage(cat, currentPublisher);
      };
    });

    const updateBooksDisplay = () => {
      const q = searchInput ? searchInput.value.trim().toLowerCase() : '';
      let books = (selectedCategory === 'Todos') 
        ? DEFAULT_BOOKS 
        : DEFAULT_BOOKS.filter(b => b.genres && b.genres.includes(selectedCategory));

      // Apply Publisher Filter
      if (currentPublisher === 'marvel') {
        books = books.filter(b => 
          (b.publisher === 'marvel') ||
          (b.author && b.author.toLowerCase().includes('marvel')) ||
          (b.genres && b.genres.includes('Marvel')) ||
          (b.title && (b.title.toLowerCase().includes('deadpool') || b.title.toLowerCase().includes('the boys')))
        );
      } else if (currentPublisher === 'dc') {
        books = books.filter(b => 
          (b.publisher === 'dc') ||
          (b.author && b.author.toLowerCase().includes('dc')) ||
          (b.genres && b.genres.includes('DC'))
        );
      } else if (currentPublisher === 'darkside') {
        books = books.filter(b => 
          (b.publisher === 'darkside') ||
          (b.genres && (b.genres.includes('Terror & Mistério') || b.genres.includes('DarkSide'))) ||
          (b.author && (b.author.toLowerCase().includes('warren') || b.author.toLowerCase().includes('freida') || b.author.toLowerCase().includes('king') || b.author.toLowerCase().includes('darkside')))
        );
      } else if (currentPublisher === 'turma_da_monica') {
        books = books.filter(b => 
          (b.publisher === 'turma_da_monica') ||
          (b.author && b.author.toLowerCase().includes('mauricio')) ||
          (b.genres && b.genres.includes('Turma da Mônica'))
        );
      } else if (currentPublisher === 'psicologia') {
        books = books.filter(b => 
          (b.publisher === 'psicologia') ||
          (b.genres && (b.genres.includes('Psicologia & Saúde Mental') || b.genres.includes('Psicologia'))) ||
          (b.author && (b.author.toLowerCase().includes('freud') || b.author.toLowerCase().includes('carlson') || b.author.toLowerCase().includes('pinker') || b.author.toLowerCase().includes('vigotsky') || b.author.toLowerCase().includes('luria') || b.author.toLowerCase().includes('jago') || b.author.toLowerCase().includes('zepeda')))
        );
      } else if (currentPublisher === 'infantil') {
        books = books.filter(b => 
          (b.publisher === 'infantil') ||
          (b.genres && (b.genres.includes('Infantil & Família') || b.genres.includes('Infantil')))
        );
      } else if (currentPublisher === 'saint_seiya') {
        books = books.filter(b => 
          (b.publisher === 'saint_seiya') ||
          (b.title && (b.title.toLowerCase().includes('saint seiya') || b.title.toLowerCase().includes('cavaleiros do zodiaco') || b.title.toLowerCase().includes('cavaleiros do zodíaco'))) ||
          (b.genres && (b.genres.includes('Saint Seiya') || b.genres.includes('Mangás & Anime')))
        );
      }

      // Apply Search Query
      if (q) {
        books = books.filter(b => 
          (b.title && b.title.toLowerCase().includes(q)) ||
          (b.author && b.author.toLowerCase().includes(q)) ||
          (b.genres && b.genres.some(g => g.toLowerCase().includes(q))) ||
          (b.description && b.description.toLowerCase().includes(q))
        );
      }

      if (books.length === 0) {
        let emptyMessage = `Nenhum livro ou HQ encontrado para "${q || selectedCategory}".`;
        if (currentPublisher === 'dc') {
          emptyMessage = `⚡ Nenhuma HQ da DC Comics encontrada no momento.`;
        } else if (currentPublisher === 'marvel') {
          emptyMessage = `🦸 Nenhuma HQ da Marvel encontrada para essa seleção.`;
        } else if (currentPublisher === 'darkside') {
          emptyMessage = `💀 Nenhum livro de terror ou da DarkSide encontrado para essa seleção.`;
        }
        grid.innerHTML = `<div class="no-results" style="grid-column: 1/-1; text-align: center; padding: 50px 20px; color: var(--text-secondary); font-size: 1rem;">${emptyMessage}</div>`;
        return;
      }

      grid.innerHTML = books.map((book, i) => createBookCardHTML(book, i)).join('');
      attachBookCardEvents(grid);
    };

    if (searchInput && !searchInput.dataset.bound) {
      searchInput.dataset.bound = "true";
      searchInput.oninput = () => updateBooksDisplay();
    }

    updateBooksDisplay();
  }

  // Generate Card HTML for Books & HQs
  function createBookCardHTML(book, index) {
    const title = book.title || 'Livro Sem Título';
    const author = book.author || 'Autor Desconhecido';
    const rating = book.rating ? book.rating.toFixed(1) : '9.5';
    const year = book.year || '2024';
    const pages = book.duration || 'Livro';
    const posterSrc = book.poster || 'https://i.imgur.com/cb5ZH4n.png';
    const badgeText = (author && author.toLowerCase().includes('marvel')) 
      ? '📖 HQ MARVEL' 
      : (book.genres && book.genres.includes('HQs & Quadrinhos')) 
        ? '📖 HQ' 
        : '📖 LIVRO';

    return `
      <div class="movie-card book-card" data-book-id="${book.id}" data-id="${book.id}" data-type="book" style="cursor: pointer; animation-delay: ${index * 0.05}s">
        <img class="movie-card-poster" src="${posterSrc}" alt="${title}" loading="lazy" referrerpolicy="no-referrer"
             onerror="this.onerror=null; this.src='https://i.imgur.com/cb5ZH4n.png';">
        <div style="position: absolute; top: 10px; left: 10px; z-index: 4; background: rgba(229, 9, 20, 0.9); color: white; font-size: 0.65rem; font-weight: 800; padding: 3px 8px; border-radius: var(--radius-sm); text-transform: uppercase;">
          ${badgeText}
        </div>
        <div class="movie-card-overlay">
          <div class="movie-card-play" style="border-radius: 50%; width: 50px; height: 50px; font-size: 1.2rem; display: flex; align-items: center; justify-content: center; background: var(--accent); color: white;">
            📖
          </div>
        </div>
        <div class="movie-card-info">
          <h3 class="movie-card-title">${title}</h3>
          <p style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 4px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${author}</p>
          <div class="movie-card-meta">
            <span class="card-rating">★ ${rating}</span>
            <span>${pages}</span>
          </div>
        </div>
      </div>
    `;
  }

  // Attach Events to Book Cards
  function attachBookCardEvents(container) {
    if (!container) return;
    container.querySelectorAll('.book-card').forEach(card => {
      card.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const bookId = card.getAttribute('data-book-id') || card.getAttribute('data-id');
        const book = DEFAULT_BOOKS.find(b => String(b.id) === String(bookId));
        if (book) {
          openBookReader(book);
        }
      };
    });
  }

  // Zoom Logic for Book Reader
  function applyBookReaderZoom() {
    const iframe = document.getElementById('book-reader-iframe') || DOM.bookReaderIframe;
    const zoomLabel = document.getElementById('book-reader-zoom-level');
    const zoomVal = STATE.bookReaderZoom || 100;

    if (zoomLabel) {
      zoomLabel.textContent = `${zoomVal}%`;
    }

    if (iframe) {
      iframe.style.transform = 'none';
      if (zoomVal <= 100) {
        iframe.style.width = '100%';
        iframe.style.height = '100%';
      } else {
        iframe.style.width = `${zoomVal}%`;
        iframe.style.height = `${zoomVal}%`;
      }
    }
  }

  function changeBookReaderZoom(delta) {
    let current = STATE.bookReaderZoom || 100;
    if (delta === 0) {
      current = 100;
    } else {
      current = Math.min(250, Math.max(60, current + delta));
    }
    STATE.bookReaderZoom = current;
    applyBookReaderZoom();
  }

  // Pinch-to-Zoom (Dois Dedos no Celular / Touch)
  let initialPinchDist = 0;
  let initialPinchZoom = 100;

  function setupPinchToZoom() {
    const container = document.getElementById('book-reader-modal');
    if (!container || container.dataset.pinchBound) return;
    container.dataset.pinchBound = "true";

    container.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        initialPinchDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        initialPinchZoom = STATE.bookReaderZoom || 100;
      }
    }, { passive: true });

    container.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && initialPinchDist > 0) {
        const currDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const ratio = currDist / initialPinchDist;
        let newZoom = Math.round(initialPinchZoom * ratio);
        newZoom = Math.min(250, Math.max(60, newZoom));
        STATE.bookReaderZoom = newZoom;
        applyBookReaderZoom();
      }
    }, { passive: true });

    container.addEventListener('touchend', (e) => {
      if (e.touches.length < 2) {
        initialPinchDist = 0;
      }
    }, { passive: true });
  }

  // Open Book Reader Modal
  function openBookReader(book) {
    const modal = document.getElementById('book-reader-modal') || DOM.bookReaderModal;
    const iframe = document.getElementById('book-reader-iframe') || DOM.bookReaderIframe;
    const titleEl = document.getElementById('book-reader-title') || DOM.bookReaderTitle;
    const badgeEl = document.getElementById('book-reader-badge') || DOM.bookReaderBadge;
    const extBtn = document.getElementById('book-reader-external-btn') || DOM.bookReaderExternalBtn;

    if (!modal || !iframe) {
      console.warn("Reader modal or iframe element not found!");
      return;
    }

    const embedUrl = getEmbeddableReaderUrl(book.readerUrl);

    if (titleEl) titleEl.textContent = book.title || 'Leitor de Livros e HQs';
    if (badgeEl) badgeEl.textContent = (book.genres && book.genres[0]) ? `📖 ${book.genres[0].toUpperCase()}` : '📚 LEITOR DARKFLIX';
    iframe.src = embedUrl;

    if (extBtn) {
      extBtn.href = book.readerUrl || embedUrl;
    }

    STATE.bookReaderZoom = 100;
    applyBookReaderZoom();
    setupPinchToZoom();

    modal.style.display = 'flex';
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';

    // Rastrear leitura de livros/HQs para conquistas (ex.: Cavaleiros do Zodíaco / Saint Seiya)
    if (STATE.bookReadTimer) {
      clearTimeout(STATE.bookReadTimer);
      STATE.bookReadTimer = null;
    }
    STATE.bookReadTimer = setTimeout(() => {
      const m = document.getElementById('book-reader-modal') || DOM.bookReaderModal;
      if (m && m.classList.contains('active')) {
        registrarLeituraConquista(book);
      }
    }, 15000);
  }

  function closeBookReader() {
    if (STATE.bookReadTimer) {
      clearTimeout(STATE.bookReadTimer);
      STATE.bookReadTimer = null;
    }
    const modal = document.getElementById('book-reader-modal') || DOM.bookReaderModal;
    const iframe = document.getElementById('book-reader-iframe') || DOM.bookReaderIframe;
    if (iframe) iframe.src = '';
    STATE.bookReaderZoom = 100;
    applyBookReaderZoom();
    if (modal) {
      modal.classList.remove('active');
      modal.style.display = 'none';
    }
    document.body.style.overflow = '';
  }

  function toggleBookReaderFullscreen() {
    const container = document.querySelector('.book-reader-container');
    if (!container) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(err => console.warn(err));
    } else {
      if (container.requestFullscreen) {
        container.requestFullscreen().catch(err => console.warn(err));
      } else if (container.webkitRequestFullscreen) {
        container.webkitRequestFullscreen();
      }
    }
  }

  const listaCanais = [
    // ===== TWITCH STREAMERS (30+) =====
    { id: "twitch_gaules", nome: "Gaules", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/ea0fe422-84bd-4aee-9d10-fd4b0b3a7054-profile_image-70x70.png", url: "https://www.twitch.tv/gaules" },
    { id: "twitch_alanzoka", nome: "Alanzoka", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/64d44235-1dee-4bca-95da-bee1ee96eea3-profile_image-70x70.png", url: "https://www.twitch.tv/alanzoka" },
    { id: "twitch_casimito", nome: "Casimito", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/32805a78-d927-48bd-8089-bf5efed53ea4-profile_image-70x70.png", url: "https://www.twitch.tv/casimito" },
    { id: "twitch_kennzy", nome: "Kennzy", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/b417a2df-b224-4869-adc6-61951b5f0d9a-profile_image-70x70.png", url: "https://www.twitch.tv/kennzy" },
    { id: "twitch_pijack11", nome: "Pijack11", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/f21a0dd5-7b35-4e38-8f92-71e9e39f4c07-profile_image-70x70.png", url: "https://www.twitch.tv/pijack11" },
    { id: "twitch_ishowspeed", nome: "IShowSpeed", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/46a38d3a-a39c-4c43-ac12-c331b1c469c2-profile_image-70x70.png", url: "https://www.twitch.tv/ishowspeed" },
    { id: "twitch_coringa", nome: "Coringa", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/3f038015-59f4-44f3-8a82-7437d3afd068-profile_image-70x70.png", url: "https://www.twitch.tv/coringa" },
    { id: "twitch_paulinholokobr", nome: "Paulinho o Loko", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/d96bbd7a-26e5-4c5e-b6a5-149d708a973b-profile_image-70x70.png", url: "https://www.twitch.tv/paulinholokobr" },
    { id: "twitch_bisteconee", nome: "Bisteconee", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/00aed781-c3f2-49d8-88a4-3d6f0feb4b0f-profile_image-70x70.png", url: "https://www.twitch.tv/bisteconee" },
    { id: "twitch_cellbit", nome: "Cellbit", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/0595cdd0-65a7-4fa3-996d-323cf3a54be1-profile_image-70x70.png", url: "https://www.twitch.tv/cellbit" },
    { id: "twitch_felps", nome: "Felps", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/2626d071-0773-47f3-867e-a027412bdb2a-profile_image-70x70.png", url: "https://www.twitch.tv/felps" },
    { id: "twitch_baiano", nome: "Baiano", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/05396d4d-7af0-4b9b-8c7e-c03563b4d448-profile_image-70x70.png", url: "https://www.twitch.tv/baiano" },
    { id: "twitch_xqc", nome: "xQc", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/xqc-profile_image-9298dca608632101-70x70.jpeg", url: "https://www.twitch.tv/xqc" },
    { id: "twitch_kaicenat", nome: "Kai Cenat", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/bf6a04cf-3f44-4986-8eed-5c36bfad542b-profile_image-70x70.png", url: "https://www.twitch.tv/kaicenat" },
    { id: "twitch_tarik", nome: "Tarik", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/f04d2a14-8d63-4cd5-a469-7ec2cd6e5ce3-profile_image-70x70.png", url: "https://www.twitch.tv/tarik" },
    { id: "twitch_ninja", nome: "Ninja", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/90d40495-f467-4911-9035-72d8d10a49c5-profile_image-70x70.png", url: "https://www.twitch.tv/ninja" },
    { id: "twitch_pokimane", nome: "Pokimane", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/912232e8-9e53-4fb7-aac4-14aed07869ca-profile_image-70x70.png", url: "https://www.twitch.tv/pokimane" },
    { id: "twitch_auronplay", nome: "AuronPlay", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/f1ea7d5a-ab2c-4e91-bba5-3ce211adfc3b-profile_image-70x70.png", url: "https://www.twitch.tv/auronplay" },
    { id: "twitch_ibai", nome: "Ibai", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/574228be-01ef-4eab-bc0e-a4f6b68bedba-profile_image-70x70.png", url: "https://www.twitch.tv/ibai" },
    { id: "twitch_thegrefg", nome: "TheGrefg", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/bc9e7c87-c85a-45a6-9e45-0eb1e87eb47a-profile_image-70x70.png", url: "https://www.twitch.tv/thegrefg" },
    { id: "twitch_rubius", nome: "Rubius", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/a2592e98-5ba6-4c9a-9d9e-cf036d6f64c2-profile_image-70x70.jpg", url: "https://www.twitch.tv/rubius" },
    { id: "twitch_moistcr1tikal", nome: "MoistCr1TiKaL", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/df6f775d-8794-4cbe-aa85-dbdc72975696-profile_image-70x70.png", url: "https://www.twitch.tv/moistcr1tikal" },
    { id: "twitch_summit1g", nome: "Summit1g", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/99aa4739-21d6-40af-86ae-4b4d3457fce4-profile_image-70x70.png", url: "https://www.twitch.tv/summit1g" },
    { id: "twitch_shroud", nome: "Shroud", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/c754eebf-745b-4e0a-814a-10bcaecaabbc-profile_image-70x70.png", url: "https://www.twitch.tv/shroud" },
    { id: "twitch_tfue", nome: "Tfue", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/f65f290a-d37e-4c33-bc74-de6049eddf55-profile_image-70x70.png", url: "https://www.twitch.tv/tfue" },
    { id: "twitch_nickmercs", nome: "NICKMERCS", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/b04e20be-6c0b-4379-b163-7f9a928e03f0-profile_image-70x70.png", url: "https://www.twitch.tv/nickmercs" },
    { id: "twitch_hasanabi", nome: "HasanAbi", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/0347a9aa-e396-49a5-b0f1-31261704bab8-profile_image-70x70.jpeg", url: "https://www.twitch.tv/hasanabi" },
    { id: "twitch_sodapoppin", nome: "Sodapoppin", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/fc7b15b2-e400-4e74-8c8b-2ad3725e5770-profile_image-70x70.png", url: "https://www.twitch.tv/sodapoppin" },
    { id: "twitch_loud_coringa", nome: "LOUD Coringa", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/3f038015-59f4-44f3-8a82-7437d3afd068-profile_image-70x70.png", url: "https://www.twitch.tv/loud_coringa" },
    { id: "twitch_yoda", nome: "YoDa", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/e5e89aba-723b-4ba1-852c-d8fba19b1da1-profile_image-70x70.png", url: "https://www.twitch.tv/yoda" },
    { id: "twitch_liminhag", nome: "Liminha", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/user-default-pictures-uv/dbdc9198-def8-11e9-8681-784f43822e80-profile_image-70x70.png", url: "https://www.twitch.tv/liminhag" },
    { id: "twitch_juansguarnizo", nome: "JuanSGuarnizo", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/74586414-e27b-4347-89c5-109e42ac3e1d-profile_image-70x70.png", url: "https://www.twitch.tv/juansguarnizo" },
    { id: "twitch_elspreen", nome: "ElSpreen", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/d4885242-febf-4a11-a42a-a0ad52474ee2-profile_image-70x70.png", url: "https://www.twitch.tv/elspreen" },
    { id: "twitch_quackity", nome: "Quackity", categoria: "twitch", logo: "https://static-cdn.jtvnw.net/jtv_user_pictures/4c2864d1-2739-4e10-ac60-7f74f30feef4-profile_image-70x70.png", url: "https://www.twitch.tv/quackity" },
    {
      id: "nicktoons",
      nome: "NickToons",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/b/b7/Nicktoons_2023_logo.png",
      url: "https://stmv2.srvif.com/nicktoons/nicktoons/playlist.m3u8"
    },
    {
      id: "nickelodeon",
      nome: "Nickelodeon",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/7/71/Nickelodeon_2023_logo.svg",
      url: "https://x1co.com.br/hls/stream.m3u8"
    },
    {
      id: "novo-canal",
      nome: "NOVO CANAL",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/commons/a/ab/NOVO_CANAL_-_LOGO.jpg",
      url: "http://189.86.89.116/hls-live/livenc/_definst_/liveevent/livestream.m3u8"
    },
    {
      id: "sbt",
      nome: "SBT",
      categoria: "aberto",
      logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQFkL6YgXliqq5tf35NK2b8VFk4b-NGErBH1w&s",
      url: "https://cdn.jmvstream.com/w/LVW-10801/LVW10801_Xvg4R0u57n/playlist.m3u8"
    },
    {
      id: "record-tv",
      nome: "Record TV",
      categoria: "aberto",
      logo: "https://logodownload.org/wp-content/uploads/2013/12/record-tv-logo.png",
      url: "https://cdn.jmvstream.com/w/LVW-10842/LVW10842_513N26MDBL/playlist.m3u8"
    },
    {
      id: "tv-cultura",
      nome: "TV Cultura",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/commons/8/82/Cultura_logo_2013.svg",
      url: "https://player-tvcultura.stream.uol.com.br/live/tvcultura.m3u8"
    },
    {
      id: "band",
      nome: "Band",
      categoria: "aberto",
      logo: "https://e7.pngegg.com/pngimages/1008/95/png-clipart-tv-bandeirantes-campinas-logo-tv-bandeirantes-rio-de-janeiro-band-logo-band.png",
      url: "https://5b7f3c45ab7c2.streamlock.net/arapuan/ngrp:arapuan_all/chunklist.m3u8"
    },
    {
      id: "boas-novas",
      nome: "Boas Novas",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/pt/3/39/Rede_Boas_Novas.png",
      url: "https://cdn.jmvstream.com/w/LVW-9375/LVW9375_6i0wPBCHYc/playlist.m3u8?checkedby:iptvcat.com"
    },
    {
      id: "bob-leponge-uk",
      nome: "Bob L'eponge UK",
      categoria: "fechado",
      logo: "https://toppng.com/uploads/preview/spongebob-squarepants-image-bob-esponja-logo-115629249569phjmqytif.png",
      url: "https://jmp2.uk/stvp-FRAJ3800010QO"
    },
    {
      id: "discovery-turbo",
      nome: "Discovery Turbo",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Discovery_Turbo_logo.svg/1280px-Discovery_Turbo_logo.svg.png",
      url: "https://cdn-5.nxplay.com.br/DISCOVERY_TURBO_NX/index.m3u8"
    },
    {
      id: "discovery-channel",
      nome: "Discovery Channel",
      categoria: "fechado",
      logo: "https://toppng.com/uploads/preview/discovery-channel-logo-vector-11574229905pblh5eesph.png",
      url: "https://cdn-5.nxplay.com.br/DISCOVERY_CHANNEL_NX/index.m3u8"
    },
    {
      id: "lifetime",
      nome: "Lifetime",
      categoria: "fechado",
      logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSkGjad5yikdf-t1f8RTk1gfdEIE3Nvx7f7Cw&s",
      url: "https://cdn-3.nxplay.com.br/LIFE_TIME_TK/index.m3u8"
    },
    {
      id: "rede-brasil",
      nome: "Rede Brasil",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/commons/b/bc/Rede_Brasil_de_Televis%C3%A3o_Logo2023.png",
      url: "https://video09.logicahost.com.br/redebrasiloficial/redebrasiloficial/playlist.m3u8"
    },
    {
      id: "playtv",
      nome: "PlayTV",
      categoria: "fechado",
      logo: "https://static.wikia.nocookie.net/logofic/images/f/f9/Playtv.png/revision/latest/scale-to-width-down/785?cb=20200518115119&path-prefix=pt-br",
      url: "https://isaocorp.cloudecast.com/playtv/index.m3u8"
    },
    {
      id: "gospel-cartoon",
      nome: "Gospel Cartoon",
      categoria: "fechado",
      logo: "https://www.cxtv.com.br/img/Tvs/Logo/webp-l/f0a3c3c7b9a651e847d86dd71bbb5551.webp",
      url: "https://stmv1.srvif.com/gospelcartoon/gospelcartoon/playlist.m3u8"
    },
    {
      id: "gospel-movies-television",
      nome: "Gospel Movies Television",
      categoria: "fechado",
      logo: "https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEiM_jxvdheT60ZpD3nThvOsVJgZ6LCnU8X1iX8l1OW544agWFu5pFUr8pnDzwjrh5VfiYPMrP-Lc-xkuFRjkt4HpLYhStsS-KbUFoW-5ptE_yrbh9dXLkcCj_AiK_DKcJ9YlV4Zj7-VKNnQ5hj9fDykTEn3tCrKGjbsohC2nkLmZXyrqEjOWTZVCzdcaTw/w1200-h630-p-k-no-nu/GOSPEL%20MOVIES%20TELEVISION.webp",
      url: "https://stmv1.srvif.com/gospelf/gospelf/playlist.m3u8"
    },
    {
      id: "kuriakakos-kids",
      nome: "Kuriakakos Kids",
      categoria: "fechado",
      logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQtlQdZuh4ehWK6jV38JyJ1ERiivxWS2Rw_9A&s",
      url: "https://w2.manasat.com/kkids/smil:kkids.smil/playlist.m3u8"
    },
    {
      id: "loading-tv",
      nome: "Loading TV",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/f/fa/Logo_loading.png",
      url: "https://stmv1.srvif.com/loadingtv/loadingtv/playlist.m3u8"
    },
    {
      id: "tv-serie",
      nome: "TV Serie",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/f/f2/Logo_Canal%2B_S%C3%A9ries_2013.svg",
      url: "https://stmv1.srvif.com/tvserie/tvserie/playlist.m3u8"
    },
    {
      id: "tv-nbn",
      nome: "TV NBN",
      categoria: "aberto",
      logo: "https://www.tvnbn.com.br/wp-content/uploads/2018/08/logo-TVNBN-300-100.png",
      url: "https://cdn.jmvstream.com/w/LVW-8410/LVW8410_uiZOVm6vz1/playlist.m3u8"
    },
    {
      id: "mr-bean-animated",
      nome: "Mr. Bean Animated",
      categoria: "fechado",
      logo: "https://e7.pngegg.com/pngimages/618/786/png-clipart-video-youtube-animated-cartoon-animated-series-mr-bean-dance.png",
      url: "https://amg00627-banijay-amg00627c35-tcl-us-4282.playouts.now.amagi.tv/playlist/amg00627-banijayfast-mrbeanbr-tclus/playlist.m3u8?ROGERIOTORRES"
    },
    {
      id: "moranguinho-hd",
      nome: "Moranguinho ᴴᴰ",
      categoria: "fechado",
      logo: "https://i.pinimg.com/originals/7e/a7/45/7ea745bd319c3ac14646a8d3b2d95b21.png",
      url: "https://ssai-ads.api.leiniao.com/global-adinsertion-api/hls/live/v2/15d2d4a8f740492cb0f81cbb1feb5123/playlist.m3u8?ROGERIOTORRES"
    },
    {
      id: "ministerio-infantil-hd",
      nome: "Ministério Infantil ᴴᴰ",
      categoria: "fechado",
      logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRkNKPvTYobDU-Uu73q07GSR4yPc4uucTHmPA&s",
      url: "https://stmv4.voxtvhd.com.br/1990/1990/playlist.m3u8?ROGERIOTORRES"
    },
    {
      id: "jetsons-tv",
      nome: "Jetsons TV",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/5/59/The_Jetsons_%28television_series_logo%29.png",
      url: "https://stmv1.srvif.com/jetsontv/jetsontv/playlist.m3u8"
    },
    {
      id: "medo-tv-hd",
      nome: "Medo TV ᴴᴰ",
      categoria: "fechado",
      logo: "https://png.pngtree.com/png-vector/20250825/ourmid/pngtree-ghostface-scream-movie-night-retro-1980s-horror-comic-cover-art-png-image_17207103.webp",
      url: "https://stream.ads.ottera.tv/playlist.m3u8?network_id=4865"
    },
    {
      id: "runtime-crime-hd",
      nome: "Run:Time Crime ᴴᴰ",
      categoria: "fechado",
      logo: "https://images.seeklogo.com/logo-png/20/2/crime-rock-band-logo-png_seeklogo-209741.png",
      url: "https://stream.ads.ottera.tv/playlist.m3u8?network_id=4864"
    },
    {
      id: "anime-tv",
      nome: "Anime TV",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/e/e2/AnimeCentral.PNG",
      url: "https://stmv2.painelvideocast.com.br/animetv/animetv/chunklist.m3u8?ROGERIOTORRES"
    },
    {
      id: "hallo-anime-hd",
      nome: "Hallo Anime ᴴᴰ",
      categoria: "fechado",
      logo: "https://image.pngaaa.com/352/1697352-middle.png",
      url: "https://cdn-3.nxplay.com.br/HALLOANIME/index.m3u8?ROGERIOTORRES"
    },
    {
      id: "otaku-sign-tv-hd",
      nome: "Otaku Sign TV ᴴᴰ",
      categoria: "fechado",
      logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS_dbjREOJ8G0HpLjXRiBoYyAB5Kphb3y12Sw&s",
      url: "https://stmv1.srvif.com/anime/anime/playlist.m3u8?hls_ctx=9o6p063n"
    },
    {
      id: "mojitv-hd",
      nome: "MojiTV ᴴᴰ",
      categoria: "fechado",
      logo: "https://logowik.com/content/uploads/images/moji9857.logowik.com.webp",
      url: "https://d29h829bjuxghm.cloudfront.net/hls/master.m3u8?ads.xumo_channelId=99992140&ads.xumo_streamId=99992140&ads.channelId=99992140&ads.csid=lgchannels_br_odmediabrazil_ssai&ads.channelName=odmediabrazil_br&ads.xumo_contentName=ODMediaBrazil&ads.xumo_contentId=3193&ads.xumo_providerName=ODMediaBrazil&ads.xumo_providerId=3193&ads.content_category=IAB6&ads.content_genre=kids&ads.content_language=pt&ads.content_rating=tv-g&ads.coppa=1&ads.did=[IFA]&ads.is_lat=[LMT]&ads.us_privacy=[US_PRIVACY]&ads.gdpr=[GDPR]&ads.gdpr_consent=[GDPR_CONSENT]&ads.devicemake=[DEVICE_MAKE]&ads.appName=[APP_NAME]&ads.app_bundle=[APP_BUNDLE]&ads.app_version=[APP_VERSION]&ads.fck=[FCK]&ads.viewsize=[VIEWSIZE]&ads.givn=[NONCE]&ads.app_storeurl=[APP_STOREURL]"
    },
    {
      id: "sonic",
      nome: "Sonic",
      categoria: "fechado",
      logo: "https://www.citypng.com/public/uploads/preview/sonic-logo-word-art-free-png-701751694708949q5sudrfmc1.png",
      url: "https://d1si3n1st4nkgb.cloudfront.net/10000/88876021/hls/master.m3u8?ads.xumo_channelId=88876021"
    },
    {
      id: "tv-max",
      nome: "Tv Max",
      categoria: "fechado",
      logo: "https://static.wixstatic.com/media/0f057e_8a28dc905a0949ecaeba9368cd313d0d~mv2.png/v1/fill/w_289,h_289,al_c/0f057e_8a28dc905a0949ecaeba9368cd313d0d~mv2.png",
      url: "https://video09.logicahost.com.br/tvmax/tvmax/chunklist.m3u8?ROGERIOTORRES"
    },
    {
      id: "the-walking-dead-hd",
      nome: "The Walking Dead ᴴᴰ",
      categoria: "fechado",
      logo: "https://e1.pngegg.com/pngimages/364/48/png-clipart-the-walking-dead-serie-folders-the-walking-dead-logo.png",
      url: "https://amg01822-amc-amg01822c1-lg-br-8375.playouts.now.amagi.tv/playlist/amg01822-amcnetworkslatinamericallcfast-thewalkingdeadbyamcbr-lgbr/playlist.m3u8?ROGERIOTORRES"
    },
    {
      id: "top-tv",
      nome: "Top tv",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/9/94/LOGO_TOP_TV_HD.png",
      url: "https://isaocorp.cloudecast.com/toptv/tracks-v1a1/mono.m3u8?ROGERIOTORRES"
    },
    {
      id: "filmes-top-mix",
      nome: "Filmes top mix",
      categoria: "fechado",
      logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRU8Sw_OY0ty-j2lLRlDf5mv-GjQBxH-t_MAA&s",
      url: "https://video03.logicahost.com.br/filmestopmixtv/filmestopmixtv/chunklist.m3u8?ROGERIOTORRES"
    },
    {
      id: "fifa-plus-hispanic",
      nome: "FIFA+ Hispanic America (720p)",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/0/01/FIFA%2B.svg",
      url: "https://6c849fb3.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/TEctbXhfRklGQVBsdXNTcGFuaXNoLTFfSExT/playlist.m3u8?checkedby:iptvcat.com"
    },
    {
      id: "classics-hd",
      nome: "Classics ᴴᴰ",
      categoria: "fechado",
      logo: "https://thumbs.dreamstime.com/b/carimbo-de-borracha-cl%C3%A1ssico-dos-filmes-12384807.jpg",
      url: "https://spt-sonyoneclassicas-1-br.samsung.wurl.tv/playlist.m3u8?ROGERIOTORRES"
    },
    {
      id: "xumo-filmes-hd",
      nome: "Xumo Filmes ᴴᴰ",
      categoria: "fechado",
      logo: "https://images.seeklogo.com/logo-png/31/2/hd-filmes-logo-png_seeklogo-316948.png",
      url: "https://d29h829bjuxghm.cloudfront.net/hls/master.m3u8?ads.xumo_channelId=99992307&ads.xumo_streamId=99992307&ads.channelId=99992307&ads.csid=lgchannels_br_xumofreemoviesbrazil_ssai&ads.channelName=xumofreemoviesbrazil_br&ads.xumo_contentName=XumoFreeMoviesBrazil&ads.xumo_contentId=5&ads.xumo_providerName=XumoFreeMoviesBrazil&ads.xumo_providerId=5&ads.content_category=IAB1-7&ads.content_genre=Movies&ads.content_language=en&ads.content_rating=tv-ma&ads.coppa=0&ads.did=[IFA]&ads.is_lat=[LMT]&ads.us_privacy=[US_PRIVACY]&ads.gdpr=[GDPR]&ads.gdpr_consent=[GDPR_CONSENT]&ads.devicemake=[DEVICE_MAKE]&ads.appName=[APP_NAME]&ads.app_bundle=[APP_BUNDLE]&ads.app_version=[APP_VERSION]&ads.fck=[FCK]&ads.viewsize=[VIEWSIZE]&ads.givn=[NONCE]&ads.app_storeurl=[APP_STOREURL]"
    },
    {
      id: "spark-tv-hd",
      nome: "Spark TV ᴴᴰ",
      categoria: "fechado",
      logo: "https://play-lh.googleusercontent.com/jPdDehFaN04fiUdh_rlBYu1ft_j1Qv5X7L1AfWGbZwO-F8bvd6XGOCd50nOBF8m_04abe_AgIObgvUZOUjMEXA",
      url: "https://d25usgadhphvwi.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-sr15nxkp06uk9/playlist.m3u8?ROGERIOTORRES"
    },
    {
      id: "teletubbies",
      nome: "Teletubbies",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/pt/5/57/Teletubbies_logo.png",
      url: "https://dv8lsrd8fecw9.cloudfront.net/master.m3u8"
    },
    {
      id: "telemax",
      nome: "Telemax",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/4/4c/Telemax.png",
      url: "https://stream-gtlc.telecentro.net.ar/hls/telemaxhls/main.m3u8?checkedby:iptvcat.com"
    },
    {
      id: "happykids",
      nome: "HappyKids",
      categoria: "fechado",
      logo: "https://static.wikia.nocookie.net/logosfake/images/9/90/Happy_Kids_logo_2004.png/revision/latest?cb=20140525234116",
      url: "https://dil9xdvretp0f.cloudfront.net/index.m3u8"
    },
    {
      id: "icarly-uk",
      nome: "iCarly UK",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/3/31/ICarly_2021_logo.png",
      url: "https://jmp2.uk/stvp-FRAJ38000061J"
    },
    {
      id: "disney-xd",
      nome: "Disney XD",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/28/2009_Disney_XD_logo.svg/3840px-2009_Disney_XD_logo.svg.png",
      url: "http://23.237.104.106:8080/USA_DISNEY_XD/index.m3u8"
    },
    {
      id: "boomerang-eua",
      nome: "Boomerang EUA",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/4/41/Boomerang_tv_logo.png",
      url: "http://23.237.104.106:8080/USA_BOOMERANG/index.m3u8"
    },
    {
      id: "the-lego-channel",
      nome: "The LEGO Channel",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/24/LEGO_logo.svg/960px-LEGO_logo.svg.png",
      url: "https://dltiqboxjw21d.cloudfront.net/index.m3u8"
    },
    {
      id: "tom-and-jerry",
      nome: "Tom And Jerry",
      categoria: "fechado",
      logo: "https://pngimg.com/uploads/tom_and_jerry/tom_and_jerry_PNG42.png",
      url: "https://live20.bozztv.com/giatvplayout7/giatv-208314/playlist.m3u8"
    },
    {
      id: "tortues-ninja-uk",
      nome: "Tortues Ninja UK",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/fr/b/b6/Tortues_Ninja.png",
      url: "https://jmp2.uk/stvp-FRBA3300046W4"
    },
    {
      id: "minimax",
      nome: "Minimax",
      categoria: "fechado",
      logo: "https://images.seeklogo.com/logo-png/52/2/minimax-logo-png_seeklogo-522746.png",
      url: "https://vodzong.mjunoon.tv:8087/streamtest/disckids-157-1/playlist.m3u8"
    },
    {
      id: "disney-junior",
      nome: "Disney Junior",
      categoria: "fechado",
      logo: "https://logosmarcas.net/wp-content/uploads/2022/02/Disney-Junior-Logo.png",
      url: "http://23.237.104.106:8080/USA_DISNEY_JUNIOR/index.m3u8"
    },
    {
      id: "baby-shark",
      nome: "Baby Shark",
      categoria: "fechado",
      logo: "https://w7.pngwing.com/pngs/290/842/png-transparent-baby-shark-typography-texts-thumbnail.png",
      url: "https://c0c65b821b3542c3a4dca92702f59944.mediatailor.us-east-1.amazonaws.com/v1/master/04fd913bb278d8775298c26fdca9d9841f37601f/RakutenTV-eu_BabySharkTV/playlist.m3u8"
    },
    {
      id: "pbs-kids",
      nome: "PBS Kids",
      categoria: "fechado",
      logo: "https://static.wikia.nocookie.net/logopedia/images/1/15/PBS_Kids_Dash_%281999%29.svg/revision/latest?cb=20170814134849",
      url: "https://2-fss-2.streamhoster.com/pl_140/amlst:200914-1298290/playlist.m3u8"
    },
    {
      id: "pocoyo-uk",
      nome: "Pocoyo UK",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/Pocoyo_2024_logo.svg/1280px-Pocoyo_2024_logo.svg.png",
      url: "https://d1570v675fzhld.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-5h16j0n72d5nr/Pocoyo_FR.m3u8?ads.device_did=%7BPSID%7D&ads.device_dnt=%7BTARGETOPT%7D&ads.app_domain=%7BAPP_DOMAIN%7D&ads.app_name=%7BAPP_NAME%7D&ads.consent=%7BTC_STRING%7D&ads.ssai_vendor=SSSLIVE&ads.service_id=FR700001VJ&coppa=1"
    },
    {
      id: "record-news",
      nome: "Record News",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/76/Record_News_logo_2022.svg/3840px-Record_News_logo_2022.svg.png?utm_source=commons.wikimedia.org&utm_campaign=index&utm_content=thumbnail",
      url: "https://5cf4a2c2512a2.streamlock.net/8016/8016/playlist.m3u8"
    },
    {
      id: "cartoon-network-eua",
      nome: "Cartoon Network EUA",
      categoria: "fechado",
      logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTg03tGdzwFGhIq7SRC3sV5Bq7NlnGooNe9RQ&s",
      url: "http://23.237.104.106:8080/USA_CARTOON_NETWORK/index.m3u8"
    },
    {
      id: "mtv-eua",
      nome: "MTV EUA",
      categoria: "fechado",
      logo: "https://logospng.org/wp-content/uploads/mtv.png",
      url: "http://23.237.104.106:8080/USA_MTV/index.m3u8"
    },
    {
      id: "fx-eua",
      nome: "FX EUA",
      categoria: "fechado",
      logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTyOIIGva_5J-a3YoeT0zh4LhqQ9fwzGPB6Jw&s",
      url: "http://23.237.104.106:8080/USA_FX/index.m3u8"
    },
    {
      id: "espn-eua",
      nome: "ESPN EUA",
      categoria: "fechado",
      logo: "https://logosmarcas.net/wp-content/uploads/2020/12/ESPN-Logo-650x366.png",
      url: "http://23.237.104.106:8080/USA_ESPNU/index.m3u8"
    },
    {
      id: "cinemax-eua",
      nome: "Cinemax EUA",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/6/6a/Cinemax_LA.png?utm_source=pt.wikipedia.org&utm_campaign=index&utm_content=original",
      url: "http://23.237.104.106:8080/USA_CINEMAX/index.m3u8"
    },
    {
      id: "comedy-central-eua",
      nome: "Comedy Central EUA",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/a/aa/Comedy_Central_2018.svg",
      url: "http://23.237.104.106:8080/USA_COMEDY_CENTRAL/index.m3u8"
    },
    {
      id: "cmt-eua",
      nome: "CMT EUA",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/commons/b/b3/CMT_2017_logo.png",
      url: "http://23.237.104.106:8080/USA_CMT/index.m3u8"
    },
    {
      id: "tv-sao-luis",
      nome: "TV São Luís",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/pt/9/97/Logotipo_da_TV_S%C3%A3o_Lu%C3%ADs.png",
      url: "https://stmv1.srvif.com/tvsaoluis8/tvsaoluis8/playlist.m3u8"
    },
    {
      id: "redetv-mais",
      nome: "RedeTV! Mais",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/pt/0/05/Logotipo_da_RedeTV%21_%282015%E2%80%932019%29.png",
      url: "https://cdn.live.br1.jmvstream.com/webtv/AVJ-15235/playlist/playlist.m3u8"
    },
    {
      id: "tv-pampa",
      nome: "TV Pampa",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/commons/b/ba/Logotipo_da_TV_Pampa.png",
      url: "https://video04.logicahost.com.br/tvpampa/tvpampa/playlist.m3u8"
    },
    {
      id: "tv-rio-preto",
      nome: "TV Rio Preto",
      categoria: "aberto",
      logo: "https://play-lh.googleusercontent.com/1NDgTUBpCw1aBImap_fq1u0mgBQMqQaAiZQw1G9RCNmy5QcoHW1Ki4jY15MInVayuM8Tca0O3woDcXTd6vXd2Q",
      url: "https://video02.logicahost.com.br/tvriopreto/tvriopreto/playlist.m3u8?checkedby:iptvcat.com"
    },
    {
      id: "sic-tv",
      nome: "SIC TV",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/pt/f/f9/Logotipo_da_SIC_TV.png",
      url: "https://parecisfmlive.brasilstream.com.br/hls/parecisfmlive/index.m3u8"
    },
    {
      id: "tv-catve",
      nome: "TV CATVE (PR)",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/commons/6/67/Catve.png",
      url: "http://wowza4.catve.com.br:1935/live/livestream/chunklist_w529672192.m3u8"
    },
    {
      id: "master-tv",
      nome: "MASTER TV (PR)",
      categoria: "aberto",
      logo: "https://lh6.googleusercontent.com/proxy/pbyreWhPyFcni4oTIK8oQImzEx4-Tg13fm5BvYgZUlDycQAppweNBChD5LDuZP-FqYw8_hOoQrAqEqGp2E63_Do8TCPoMM6qvR6BIap2Xg0",
      url: "http://wowza4.catve.com.br:1935/mastertv/livestream/chunklist_w1821412394.m3u8"
    },
    {
      id: "tv-parana",
      nome: "TV Paraná",
      categoria: "aberto",
      logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTGOnXPAJ7oqRgNbjCBin2u2ewgu58_v3REjw&s",
      url: "http://200.189.113.201/hls/tve.m3u8"
    },
    {
      id: "tv-brasil-hd",
      nome: "TV Brasil ᴴᴰ",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b9/TV_Brasil_logo_2023.svg/1280px-TV_Brasil_logo_2023.svg.png",
      url: "https://tvbrasil-stream.ebc.com.br/index.m3u8?ROGERIOTORRES"
    },
    {
      id: "tv-camara-1",
      nome: "TV Câmara 1",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/commons/8/8e/Marca_TV_C%C3%A2mara_-_2018.png?utm_source=pt.wikipedia.org&utm_campaign=index&utm_content=original",
      url: "https://stream3.camara.gov.br/tv1/manifest.m3u8"
    },
    {
      id: "tv-assembleia-mg",
      nome: "TV Assembleia (MG)",
      categoria: "aberto",
      logo: "https://cdn.mitvstatic.com/channels/br_tv-assembleia-de-minas-gerais_m.png",
      url: "http://streaming.almg.gov.br:80/live/tvalmg.m3u8"
    },
    {
      id: "tv-litoral-panorama",
      nome: "TV Litoral Panorama",
      categoria: "aberto",
      logo: "https://www.panorama.tv.br/wp-content/uploads/sites/15/2021/03/tv-litoral-panorama.png",
      url: "http://streaming03.zas.media:1935/panorama/panorama/live.m3u8"
    },
    {
      id: "tv-terceiro-anjo",
      nome: "TV Terceiro Anjo",
      categoria: "aberto",
      logo: "https://yt3.googleusercontent.com/YgN2a0uoD1DKJjS0hmojDlvuxFHvBF99_a2EkiMw-l-oo_ylmfszdWeA6A65_uK83oqVjwrGPjs=s900-c-k-c0x00ffffff-no-rj",
      url: "http://streamer1.streamhost.org:1935/salive/GMI3anjoh/livestream.m3u8"
    },
    {
      id: "canal-38",
      nome: "Canal 38",
      categoria: "aberto",
      logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSJRm9-US3lIPLmQG3poj-mgQ-VPsk1ilGL1g&s",
      url: "https://cdn.jmvstream.com/w/LVW-8503/LVW8503_d0V5oduFlK/playlist.m3u8?checkedby:iptvcat.com"
    },
    {
      id: "canale-7-italia",
      nome: "Canale 7 [Italia]",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/commons/2/24/Canale_7.png",
      url: "http://wms.shared.streamshow.it:1935/canale7/canale7/live.m3u8"
    },
    {
      id: "tv-guarapari",
      nome: "TV Guarapari",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/pt/d/d3/Logotipo_da_TV_Guararapes.png",
      url: "http://video.welltecnologia.com.br:1935/tvguarapari/tvguarapari/live.m3u8"
    },
    {
      id: "nova-era-tv",
      nome: "Nova Era TV",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/pt/a/a6/Logotipo_da_TV_Nova_Era.png",
      url: "http://wz3.dnip.com.br:1935/novaeratv/novaeratv.sdp/live.m3u8"
    },
    {
      id: "fifa-plus-portuguese",
      nome: "FIFA+ Portuguese",
      categoria: "aberto",
      logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTwmkdTPXGLLPs5v_lU-ebgw-vg4qZ2-XeEsQ&s",
      url: "https://e3be9ac5.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/TEctYnJfRklGQVBsdXNQb3J0dWd1ZXNlX0hMUw/playlist.m3u8"
    },
    {
      id: "multimedios-saltillo",
      nome: "Multimedios Saltillo",
      categoria: "aberto",
      logo: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSDWgRy1wTFCQdTCpgqmyamO2UW8rSa-eIc6A&s",
      url: "https://mdstrm.com/live-stream-playlist/5d5d51a4e9a40e25f4a0332c.m3u8?checkedby:iptvcat.net"
    },
    {
      id: "rede-minas-hd",
      nome: "Rede Minas ᴴᴰ",
      categoria: "aberto",
      logo: "https://images.seeklogo.com/logo-png/51/2/rede-minas-logo-png_seeklogo-516107.png",
      url: "https://8hzcavccys.zoeweb.tv/redeminas/ngrp:redeminas_all/chunklist.m3u8?ROGERIOTORRES"
    },
    {
      id: "rede-familia-hd",
      nome: "Rede Familia ᴴᴰ",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/pt/9/98/Rede_Fam%C3%ADlia.png",
      url: "https://tv03.zas.media:1936/rftv/rftv/chunklist.m3u8?ROGERIOTORRES"
    },
    {
      id: "canal-educacao-hd",
      nome: "Canal Educação ᴴᴰ",
      categoria: "aberto",
      logo: "https://www.canaleducacao.tv/images/avace/logo.png",
      url: "https://canaleducacao-stream.ebc.com.br/index.m3u8?ROGERIOTORRES"
    },
    {
      id: "sic-internacional-hd",
      nome: "SIC Internacional ᴴᴰ (PT)",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/pt/f/f8/SIC_Internacional.png",
      url: "https://d1zx6l1dn8vaj5.cloudfront.net/out/v1/b89cc37caa6d418eb423cf092a2ef970/index_4.m3u8?ROGERIOTORRES"
    },
    {
      id: "tv-gov-hd",
      nome: "TV GOV ᴴᴰ",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/commons/3/34/Canal_Gov_Logo.png",
      url: "https://canalgov-stream.ebc.com.br/index.m3u8?ROGERIOTORRES"
    },
    {
      id: "univesp-tv-hd",
      nome: "Univesp TV ᴴᴰ",
      categoria: "aberto",
      logo: "https://upload.wikimedia.org/wikipedia/pt/6/6c/Logotipo_da_Univesp_TV.jpg",
      url: "https://5b33b873179a2.streamlock.net:1443/mastertv/livestream/playlist.m3u8?ROGERIOTORRES"
    },
    {
      id: "caze-tv-hd",
      nome: "Cazé TV ᴴᴰ",
      categoria: "fechado",
      logo: "https://upload.wikimedia.org/wikipedia/pt/2/22/Logotipo_da_Caz%C3%A9TV.png",
      url: "https://www.youtube.com/watch?v=EYStZQ5FsVk"
    },
    {
      id: "desimpedidos-hd",
      nome: "Desimpedidos ᴴᴰ",
      categoria: "fechado",
      logo: "https://pbs.twimg.com/media/G6c3rnyWcAA6BBc.png",
      url: "https://ogc-desi-tcl-roku-syndication.otteravision.com/ogc/desi/desi_h265.m3u8?ROGERIOTORRES"
    },
    {
      id: "esportes-brasilia-hd",
      nome: "Esportes Brasília ᴴᴰ",
      categoria: "fechado",
      logo: "https://yt3.googleusercontent.com/ytc/AIdro_lfU7d9S8HFalRwhHkKD0J4MX0O_bl1IFRjEwHrE6iCGg=s900-c-k-c0x00ffffff-no-rj",
      url: "https://a.cdni.live/radioesporte/radioesporte/playlist.m3u8?ROGERIOTORRES"
    },
    {
      id: "racer-brasil-hd",
      nome: "Racer Brasil ᴴᴰ",
      categoria: "fechado",
      logo: "https://brasilracing.com.br/wp-content/uploads/2025/10/1.png",
      url: "https://amg16379-sports7-amg16379c2-tcl-us-4436.playouts.now.amagi.tv/playlist.m3u8?ROGERIOTORRES"
    },
    {
      id: "bluey-ao-vivo",
      nome: "Bluey Ao Vivo",
      categoria: "fechado",
      logo: "https://images.seeklogo.com/logo-png/44/2/bluey-logo-png_seeklogo-449690.png",
      url: "https://www.youtube.com/watch?v=OBe-ehVPKKk"
    },
    {
      id: "pica-pau-ao-vivo",
      nome: "Pica Pau Ao Vivo",
      categoria: "fechado",
      logo: "https://static.wikia.nocookie.net/logos/images/c/c9/Logo.png/revision/latest?cb=20160928221609&path-prefix=pt-br",
      url: "https://www.youtube.com/watch?v=xIs3odCrjZs"
    }
  ];

  let canalPlayer = null;

  function getYoutubeEmbedUrl(url) {
    let videoId = '';
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    if (match && match[2].length === 11) {
      videoId = match[2];
    }
    return videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=1&mute=0&controls=1&showinfo=0&rel=0&iv_load_policy=3&modestbranding=1&fs=1` : url;
  }

  // Extrai o nome do canal Twitch a partir de uma URL twitch.tv
  function extrairCanalTwitch(url) {
    try {
      const u = new URL(url);
      const parts = u.pathname.split('/').filter(Boolean);
      return parts[0] || null;
    } catch (e) {
      // Fallback: extrair após twitch.tv/
      const match = url.match(/twitch\.tv\/([\w]+)/);
      return match ? match[1] : null;
    }
  }

  function getTwitchEmbedUrl(channelName) {
    const parentHost = window.location.hostname || 'localhost';
    return `https://player.twitch.tv/?channel=${channelName}&parent=${parentHost}&autoplay=true&muted=false`;
  }

  async function verificarTwitchStatus(canalId, url, badgeId, itemElement) {
    const twitchChannel = extrairCanalTwitch(url);
    if (!twitchChannel) return;

    try {
      const previewUrl = `https://static-cdn.jtvnw.net/previews-ttv/live_user_${twitchChannel}-320x180.jpg?t=${Date.now()}`;
      const res = await fetch(previewUrl);
      const isLive = !res.url.includes('404_preview');
      
      const badge = document.getElementById(badgeId);
      if (badge) {
        badge.className = isLive ? 'twitch-live-badge status-live' : 'twitch-live-badge status-offline';
        badge.innerHTML = isLive ? '<span class="live-dot"></span>LIVE' : 'OFFLINE';
      }
      
      if (!isLive) {
        itemElement.classList.add('twitch-offline');
      } else {
        itemElement.classList.remove('twitch-offline');
      }
    } catch (e) {
      console.warn("Erro ao checar status da Twitch:", e);
      const badge = document.getElementById(badgeId);
      if (badge) {
        badge.className = 'twitch-live-badge status-offline';
        badge.innerText = 'OFFLINE';
      }
      itemElement.classList.add('twitch-offline');
    }
  }

  function stopCanalPlayer() {
    if (canalPlayer) {
      try {
        canalPlayer.destroy();
      } catch (e) {
        console.warn("Erro ao destruir player de canal:", e);
      }
      canalPlayer = null;
    }
    STATE.activeCanalId = null;
    const playerWrapper = document.getElementById('canal-wrapper-player');
    const infoContainer = document.getElementById('canal-info-container');
    if (playerWrapper) playerWrapper.style.display = 'none';
    if (infoContainer) infoContainer.style.display = 'none';
    const httpTip = document.getElementById('canal-http-tip');
    if (httpTip) httpTip.style.display = 'none';

    // Clear player container styles and content
    const playerContainer = document.getElementById('canal-player');
    if (playerContainer) {
      playerContainer.innerHTML = '';
      playerContainer.style.overflow = '';
      playerContainer.style.position = '';
    }
    
    // Update active session to clear currentlyWatching
    registrarSessaoAtiva();
  }

  // ===== TWITCH LIVE STATUS CACHE =====
  const twitchLiveCache = {}; // { channelUsername: { isLive: bool, checkedAt: timestamp } }
  let showcaseInterval = null;

  function getTwitchStreamers() {
    return listaCanais.filter(c => c.categoria === 'twitch');
  }

  async function checkAllTwitchStatuses() {
    const streamers = getTwitchStreamers();
    const promises = streamers.map(async (canal) => {
      const username = extrairCanalTwitch(canal.url);
      if (!username) return;
      try {
        const previewUrl = `https://static-cdn.jtvnw.net/previews-ttv/live_user_${username}-320x180.jpg?t=${Date.now()}`;
        const res = await fetch(previewUrl);
        const isLive = !res.url.includes('404_preview');
        twitchLiveCache[username] = { isLive, checkedAt: Date.now(), canalId: canal.id, nome: canal.nome, logo: canal.logo, url: canal.url };
      } catch (e) {
        if (!twitchLiveCache[username]) {
          twitchLiveCache[username] = { isLive: false, checkedAt: Date.now(), canalId: canal.id, nome: canal.nome, logo: canal.logo, url: canal.url };
        }
      }
    });
    await Promise.allSettled(promises);
  }

  function getLiveStreamers() {
    return Object.entries(twitchLiveCache)
      .filter(([_, data]) => data.isLive)
      .map(([username, data]) => ({ username, ...data }));
  }

  // ===== SHOWCASE (4 telas ao vivo) =====
  function renderShowcase() {
    const container = document.getElementById('twitch-showcase-container');
    if (!container) return;

    const category = STATE.selectedCanalCategory || 'aberto';
    if (category !== 'twitch') {
      container.style.display = 'none';
      return;
    }

    const liveStreamers = getLiveStreamers();
    if (liveStreamers.length === 0) {
      container.style.display = 'none';
      return;
    }

    container.style.display = 'grid';
    const parentHost = window.location.hostname || 'localhost';
    const slots = [
      document.getElementById('showcase-slot-0'), // Middle Top
      document.getElementById('showcase-slot-1'), // Middle Bottom
      document.getElementById('showcase-slot-2'), // Left
      document.getElementById('showcase-slot-3')  // Right
    ];

    // Pegar os 4 primeiros ao vivo (ou menos)
    const featured = liveStreamers.slice(0, 4);

    slots.forEach((slot, i) => {
      if (!slot) return;
      if (i < featured.length) {
        const s = featured[i];
        const embedUrl = `https://player.twitch.tv/?channel=${s.username}&parent=${parentHost}&autoplay=true&muted=true`;
        slot.innerHTML = `
          <iframe src="${embedUrl}" allowfullscreen></iframe>
          <div class="showcase-overlay-info" onclick="document.querySelector('[data-category=twitch]').click(); setTimeout(() => { const el = document.querySelector('[data-canal-id=${s.canalId}]'); if(el) el.click(); }, 300);">
            <img src="${s.logo}" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(s.nome)}&background=9146ff&color=fff&size=36'" alt="${s.nome}">
            <span class="showcase-name">${s.nome}</span>
            <span class="showcase-live-tag"><span class="live-dot"></span>LIVE</span>
          </div>
        `;
        slot.onclick = () => carregarCanal(s.canalId);
      } else {
        slot.innerHTML = `
          <div class="showcase-placeholder">
            <span class="showcase-placeholder-icon">📡</span>
            <span>Aguardando live...</span>
          </div>
        `;
        slot.onclick = null;
      }
    });
  }

  // ===== SIDEBAR (estilo Twitch) =====
  function getWatchHistory() {
    try {
      return JSON.parse(localStorage.getItem('darkflix_twitch_history') || '{}');
    } catch { return {}; }
  }

  function saveWatchHistory(history) {
    try {
      localStorage.setItem('darkflix_twitch_history', JSON.stringify(history));
    } catch {}
  }

  function trackWatch(canalId) {
    const history = getWatchHistory();
    history[canalId] = (history[canalId] || 0) + 1;
    saveWatchHistory(history);
  }

  function renderTwitchSidebar() {
    const sidebar = document.getElementById('twitch-sidebar');
    if (!sidebar) return;

    const streamers = getTwitchStreamers();
    if (streamers.length === 0) {
      sidebar.style.display = 'none';
      return;
    }

    sidebar.style.display = 'flex';

    const history = getWatchHistory();
    
    // Ordenar: primeiro os ao vivo, depois por histórico de visualização, depois aleatório
    const sorted = [...streamers].sort((a, b) => {
      const aUser = extrairCanalTwitch(a.url);
      const bUser = extrairCanalTwitch(b.url);
      const aLive = twitchLiveCache[aUser]?.isLive ? 1 : 0;
      const bLive = twitchLiveCache[bUser]?.isLive ? 1 : 0;
      if (bLive !== aLive) return bLive - aLive; // Lives primeiro
      const aWatch = history[a.id] || 0;
      const bWatch = history[b.id] || 0;
      return bWatch - aWatch; // Mais assistidos depois
    });

    const maxItems = 20;
    const items = sorted.slice(0, maxItems);

    sidebar.innerHTML = `
      <div class="twitch-sidebar-header" style="width: 100%; display: flex; justify-content: center; margin: 4px 0 16px; opacity: 0.85;">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="color: #fff;"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>
      </div>
    `;
    
    items.forEach(canal => {
      const username = extrairCanalTwitch(canal.url);
      const cached = twitchLiveCache[username];
      const isLive = cached?.isLive || false;

      const itemDiv = document.createElement('div');
      itemDiv.className = `twitch-sidebar-item ${isLive ? 'is-live' : 'is-offline'}`;
      itemDiv.onclick = () => {
        // Navegar para a aba Twitch e carregar o canal
        const twitchTab = document.querySelector('[data-category="twitch"]');
        if (twitchTab && !twitchTab.classList.contains('active')) {
          twitchTab.click();
        }
        carregarCanal(canal.id);
      };

      itemDiv.innerHTML = `
        <img src="${canal.logo}" alt="${canal.nome}" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(canal.nome)}&background=9146ff&color=fff&size=36'">
        ${isLive ? '<span class="sidebar-live-dot"></span>' : ''}
        <div class="twitch-sidebar-tooltip">
          <div class="tooltip-header">
            <span class="tooltip-name">${canal.nome}</span>
            <span class="tooltip-status ${isLive ? 'live' : 'offline'}">${isLive ? '🔴 AO VIVO' : 'OFFLINE'}</span>
          </div>
          ${isLive ? '<div class="tooltip-title">Assistindo agora na Twitch</div>' : '<div class="tooltip-title" style="color: rgba(255,255,255,0.35);">Canal offline no momento</div>'}
        </div>
      `;

      sidebar.appendChild(itemDiv);
    });
  }

  // ===== SHOWCASE + SIDEBAR AUTO-REFRESH =====
  async function initTwitchShowcaseAndSidebar() {
    await checkAllTwitchStatuses();
    renderShowcase();
    renderTwitchSidebar();

    // Atualizar badges na grid se visível
    updateGridBadges();

    // Auto-refresh a cada 60 segundos
    if (showcaseInterval) clearInterval(showcaseInterval);
    showcaseInterval = setInterval(async () => {
      await checkAllTwitchStatuses();
      renderShowcase();
      renderTwitchSidebar();
      updateGridBadges();
    }, 60000);
  }

  function updateGridBadges() {
    const streamers = getTwitchStreamers();
    streamers.forEach(canal => {
      const username = extrairCanalTwitch(canal.url);
      const cached = twitchLiveCache[username];
      if (!cached) return;

      const badgeId = `badge-twitch-${canal.id}`;
      const badge = document.getElementById(badgeId);
      if (badge) {
        badge.className = cached.isLive ? 'twitch-live-badge status-live' : 'twitch-live-badge status-offline';
        badge.innerHTML = cached.isLive ? '<span class="live-dot"></span>LIVE' : 'OFFLINE';
      }

      const item = badge?.closest('.canal-item');
      if (item) {
        if (cached.isLive) {
          item.classList.remove('twitch-offline');
        } else {
          item.classList.add('twitch-offline');
        }
      }
    });
  }

  // ===== INTERACTION OVERLAY LOGIC (Evitar pausa indesejada ao rolar) =====
  function initPlayerOverlay() {
    const overlay = document.getElementById('canal-player-overlay');
    const tip = document.getElementById('canal-player-overlay-tip');
    if (!overlay) return;

    let overlayTimeout = null;

    overlay.addEventListener('click', (e) => {
      // Desativar overlay temporariamente para permitir interação com o iframe
      overlay.style.pointerEvents = 'none';
      if (tip) tip.style.opacity = '0';
      
      // Re-ativar após 5 segundos de inatividade
      clearTimeout(overlayTimeout);
      overlayTimeout = setTimeout(() => {
        overlay.style.pointerEvents = 'auto';
      }, 5000);
    });

    // Re-ativar overlay imediatamente quando rolar a página
    window.addEventListener('scroll', () => {
      overlay.style.pointerEvents = 'auto';
      if (tip) tip.style.opacity = '0';
      clearTimeout(overlayTimeout);
    }, { passive: true });

    // Mostrar dica ao passar mouse ou tocar
    overlay.addEventListener('mouseenter', () => {
      if (overlay.style.pointerEvents !== 'none' && tip) {
        tip.style.opacity = '1';
      }
    });
    overlay.addEventListener('mouseleave', () => {
      if (tip) tip.style.opacity = '0';
    });
    
    overlay.addEventListener('touchstart', () => {
      if (overlay.style.pointerEvents !== 'none' && tip) {
        tip.style.opacity = '1';
        setTimeout(() => {
          if (tip) tip.style.opacity = '0';
        }, 1500);
      }
    }, { passive: true });
  }

  function renderCanaisPage() {
    const grid = document.getElementById('grid-canais');
    if (!grid) return;
    
    // Limpar e construir
    grid.innerHTML = '';
    
    // 1. Organizar por ordem alfabética
    const sortedCanais = [...listaCanais].sort((a, b) => a.nome.localeCompare(b.nome));
    
    // 2. Filtrar pela categoria ativa e ocultar canais marcados como invisíveis
    const category = STATE.selectedCanalCategory || 'aberto';
    const filteredCanais = sortedCanais.filter(canal => {
      const isHidden = STATE.hiddenChannels && STATE.hiddenChannels[canal.id] === true;
      return canal.categoria === category && !isHidden;
    });

    // Mostrar/ocultar showcase e sidebar
    const showcaseContainer = document.getElementById('twitch-showcase-container');
    const sidebar = document.getElementById('twitch-sidebar');
    const pageCanais = document.getElementById('page-canais');
    if (pageCanais) {
      pageCanais.classList.toggle('has-twitch-sidebar', category === 'twitch');
    }

    if (showcaseContainer) {
      if (category === 'twitch') {
        if (!showcaseInterval) {
          initTwitchShowcaseAndSidebar();
        } else {
          renderShowcase();
          renderTwitchSidebar();
        }
      } else {
        showcaseContainer.style.display = 'none';
        if (sidebar) sidebar.style.display = 'none';
        if (showcaseInterval) {
          clearInterval(showcaseInterval);
          showcaseInterval = null;
        }
      }
    }
    
    if (filteredCanais.length === 0) {
      grid.innerHTML = `<div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--text-secondary);">Nenhum canal nesta categoria.</div>`;
      return;
    }

    filteredCanais.forEach((canal) => {
      const item = document.createElement('div');
      
      const isMaint = STATE.maintenanceChannels && STATE.maintenanceChannels[canal.id] === true;
      item.className = 'canal-item' + (isMaint ? ' manutencao' : '');
      item.setAttribute('data-canal-id', canal.id);
      
      // Se este canal já for o canal ativo no player
      if (STATE.activeCanalId === canal.id) {
        item.className += ' active';
      }
      
      item.onclick = () => carregarCanal(canal.id);
      const isTwitch = canal.categoria === 'twitch';
      const badgeId = `badge-twitch-${canal.id}`;

      // Usar cache para status se disponível
      const username = isTwitch ? extrairCanalTwitch(canal.url) : null;
      const cached = username ? twitchLiveCache[username] : null;
      let liveBadgeHTML = '';
      if (isTwitch) {
        if (cached) {
          const statusClass = cached.isLive ? 'status-live' : 'status-offline';
          const badgeText = cached.isLive ? '<span class="live-dot"></span>LIVE' : 'OFFLINE';
          liveBadgeHTML = `<span class="twitch-live-badge ${statusClass}" id="${badgeId}">${badgeText}</span>`;
          if (!cached.isLive) item.className += ' twitch-offline';
        } else {
          liveBadgeHTML = `<span class="twitch-live-badge status-checking" id="${badgeId}"><span class="live-dot"></span>...</span>`;
        }
      }

      item.innerHTML = `
        <div style="position:relative;display:inline-block;">
          <img src="${canal.logo}" onerror="this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(canal.nome)}&background=9146ff&color=fff&size=70'">
          ${liveBadgeHTML}
        </div>
        <span>${canal.nome}</span>
      `;
      grid.appendChild(item);

      // Se não tiver cache ainda, verificar individualmente
      if (isTwitch && !cached) {
        verificarTwitchStatus(canal.id, canal.url, badgeId, item);
      }
    });
  }

  function carregarCanal(canalId) {
    const canal = listaCanais.find(c => c.id === canalId);
    if (!canal) return;

    STATE.activeCanalId = canalId;

    // Bloquear reprodução se estiver em manutenção
    if (STATE.maintenanceChannels && STATE.maintenanceChannels[canal.id] === true) {
      showToast(`O canal "${canal.nome}" está em manutenção temporária. Voltaremos em breve!`, 'info');
      return;
    }

    // Se estiver em uma Watch Party ativa e for o Anfitrião, sintonizar o novo canal para todos na sala
    if (STATE.roomActive && STATE.isHost && STATE.roomCode) {
      openCinema(canalId, canal.nome, 'canal');
      return;
    }

    const playerWrapper = document.getElementById('canal-wrapper-player');
    const infoContainer = document.getElementById('canal-info-container');
    const nameEl = document.getElementById('canal-current-name');
    const logoEl = document.getElementById('canal-current-logo');

    // Tornar elementos visíveis
    if (playerWrapper) playerWrapper.style.display = 'block';
    if (infoContainer) infoContainer.style.display = 'flex';

    // Exibir ou ocultar dica de fluxo inseguro (HTTP)
    const httpTip = document.getElementById('canal-http-tip');
    if (httpTip) {
      if (canal.url.startsWith('http://')) {
        httpTip.style.display = 'block';
      } else {
        httpTip.style.display = 'none';
      }
    }

    // Atualizar textos e logos
    if (nameEl) nameEl.innerText = canal.nome;
    if (logoEl) logoEl.src = canal.logo;

    // Atualizar link de transmissão via Web Video Caster (WVC)
    const canalWvcBtn = document.getElementById('canal-wvc-btn');
    if (canalWvcBtn) {
      canalWvcBtn.href = `wvc-x-callback://open?url=${encodeURIComponent(canal.url)}&title=${encodeURIComponent('DarkFlix Live — ' + canal.nome)}`;
    }

    // Destacar item ativo na grade
    const grid = document.getElementById('grid-canais');
    if (grid) {
      grid.querySelectorAll('.canal-item').forEach((item) => {
        const span = item.querySelector('span');
        const isActive = span && span.innerText === canal.nome;
        item.classList.toggle('active', isActive);
      });
    }

    // Instanciação do Clappr Player ou YouTube Iframe
    try {
      if (canalPlayer) {
        try { canalPlayer.destroy(); } catch(e){}
        canalPlayer = null;
      }

      const playerContainer = document.getElementById('canal-player');
      if (playerContainer) {
        playerContainer.innerHTML = '';
      }

      const isYoutube = canal.url.includes('youtube.com/') || canal.url.includes('youtu.be/');
      const isTwitch = canal.url.includes('twitch.tv/');

      if (isTwitch) {
        const twitchChannel = extrairCanalTwitch(canal.url);
        if (twitchChannel && playerContainer) {
          const embedUrl = getTwitchEmbedUrl(twitchChannel);
          playerContainer.style.overflow = 'hidden';
          playerContainer.style.position = 'relative';
          playerContainer.innerHTML = `
            <iframe src="${embedUrl}" 
                    style="width: 100%; height: 100%; border: none;" 
                    allow="autoplay; encrypted-media; fullscreen" 
                    allowfullscreen>
            </iframe>
          `;
        }
      } else if (isYoutube) {
        const embedUrl = getYoutubeEmbedUrl(canal.url);
        if (playerContainer) {
          playerContainer.style.overflow = 'hidden';
          playerContainer.style.position = 'relative';
          playerContainer.innerHTML = `
            <iframe src="${embedUrl}" 
                    style="width: 100%; height: 100%; border: none; transform: scale(1.08); transform-origin: center;" 
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" 
                    allowfullscreen>
            </iframe>
          `;
        }
      } else {
        if (playerContainer) {
          playerContainer.style.overflow = '';
          playerContainer.style.position = '';
        }
        if (typeof Clappr === 'undefined') {
          showToast('Erro: Biblioteca Clappr não foi carregada.', 'error');
          return;
        }
        canalPlayer = new Clappr.Player({
          source: canal.url,
          parentId: "#canal-player",
          autoPlay: true,
          width: '100%',
          height: '100%',
          hlsjsConfig: {
            enableWebVTT: false,
            enableCEA708Captions: false,
            renderTextTracksNatively: false
          }
        });
      }

      // Programmatically configure the Clappr video tag attributes for auto PiP
      const configureCanalVideo = () => {
        const vid = document.querySelector('#canal-player video');
        if (vid) {
          vid.setAttribute('playsinline', 'true');
          vid.setAttribute('webkit-playsinline', 'true');
          vid.setAttribute('autopictureinpicture', 'true');
          vid.setAttribute('pip', 'true');

          // Bind event listeners to update session status immediately
          if (!vid.dataset.pipListenersBound) {
            vid.addEventListener('enterpictureinpicture', () => {
              registrarSessaoAtiva();
            });
            vid.addEventListener('leavepictureinpicture', () => {
              registrarSessaoAtiva();
            });
            vid.addEventListener('play', () => {
              registrarSessaoAtiva();
            });
            vid.addEventListener('pause', () => {
              registrarSessaoAtiva();
            });
            vid.dataset.pipListenersBound = 'true';
          }
        }
      };
      configureCanalVideo();
      setTimeout(configureCanalVideo, 300);
      setTimeout(configureCanalVideo, 1000);
      setTimeout(configureCanalVideo, 2500);

      // Force display the PiP button if browser supports it and it's not a YouTube channel
      const canalPipBtn = document.getElementById('canal-pip-btn');
      if (document.pictureInPictureEnabled && canalPipBtn) {
        canalPipBtn.style.display = isYoutube ? 'none' : 'inline-flex';
      }
      
      showToast(`Carregando canal: ${canal.nome}...`, 'success');
      
      // Update active session immediately with currentlyWatching channel
      registrarSessaoAtiva();
      
      // Scroll suave para o player
      const targetScroll = playerWrapper.getBoundingClientRect().top + window.scrollY - 100;
      window.scrollTo({ top: targetScroll, behavior: 'smooth' });
      
    } catch (e) {
      console.error("Erro ao sintonizar Clappr player:", e);
      showToast("Erro ao sintonizar o canal.", "error");
    }
  }

  function renderKeysHistoryTable(keysData) {
    const listContainer = document.getElementById('admin-keys-history-list');
    if (!listContainer) return;

    const entries = Object.entries(keysData);
    if (entries.length === 0) {
      listContainer.innerHTML = `
        <tr>
          <td colspan="5" style="padding: 20px; text-align: center; color: var(--text-muted); background: transparent;">Nenhuma key no histórico.</td>
        </tr>
      `;
      return;
    }

    // Ordenar keys por data de geração (mais recentes primeiro)
    entries.sort((a, b) => {
      const timeA = a[1].generatedAt || 0;
      const timeB = b[1].generatedAt || 0;
      return timeB - timeA;
    });

    const formatarPlano = (p) => {
      const nomes = {
        'teste': 'Teste (3h)',
        'mensal': 'Mensal (30d)',
        'trimestral': 'Trimestral (90d)',
        'semestral': 'Semestral (180d)',
        'anual': 'Anual (365d)'
      };
      return nomes[p] || (p ? p.charAt(0).toUpperCase() + p.slice(1) : 'Mensal');
    };

    const agora = Date.now();

    listContainer.innerHTML = entries.map(([keyString, data]) => {
      const dataCriada = data.generatedAt ? new Date(data.generatedAt).toLocaleString('pt-BR') : '--';
      
      let statusBadge = '';
      let isActionable = true;

      if (data.revoked === true || data.expired === true) {
        statusBadge = `<span style="background: rgba(239, 68, 68, 0.15); color: #ef4444; padding: 2px 6px; border-radius: 4px; font-weight: 600; font-size: 0.7rem;">Revogada</span>`;
        isActionable = false;
      } else if (data.activated === true) {
        if (data.expiresAt && agora > data.expiresAt) {
          statusBadge = `<span style="background: rgba(156, 163, 175, 0.15); color: #9ca3af; padding: 2px 6px; border-radius: 4px; font-weight: 600; font-size: 0.7rem;">Expirada</span>`;
          isActionable = false;
        } else {
          const emailInfo = data.activatedByEmail ? ` (${data.activatedByEmail})` : '';
          statusBadge = `<span style="background: rgba(59, 130, 246, 0.15); color: #3b82f6; padding: 2px 6px; border-radius: 4px; font-weight: 600; font-size: 0.7rem;" title="Ativada por ${data.activatedBy || 'usuário'}${emailInfo}">Ativada</span>`;
        }
      } else {
        statusBadge = `<span style="background: rgba(34, 197, 94, 0.15); color: #22c55e; padding: 2px 6px; border-radius: 4px; font-weight: 600; font-size: 0.7rem;">Válida / Livre</span>`;
      }

      const copyBtn = `<button class="admin-btn-action-history" onclick="navigator.clipboard.writeText('${keyString}'); showToast('Key copiada!', 'success');" style="background: rgba(255,255,255,0.05); border: 1px solid var(--border); color: #fff; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 0.7rem; margin-right: 5px;" title="Copiar Key">📋</button>`;
      
      const expirarBtn = isActionable 
        ? `<button class="admin-btn-action-history" onclick="window.adminExpirarKeyClick('${keyString}', '${data.activatedBy || ''}')" style="background: rgba(239, 68, 68, 0.15); border: 1px solid rgba(239, 68, 68, 0.2); color: #ef4444; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 0.7rem; font-weight: 600;" title="Expirar / Invalidar Key">🚫 Expira</button>` 
        : `<span style="color: var(--text-muted); font-size: 0.7rem;">—</span>`;

      return `
        <tr style="border-bottom: 1px solid rgba(255,255,255,0.03);">
          <td style="padding: 10px; font-family: monospace; font-weight: 600; color: #fff; word-break: break-all;">${keyString}</td>
          <td style="padding: 10px; color: var(--text-secondary); white-space: nowrap;">${formatarPlano(data.plan)}</td>
          <td style="padding: 10px; color: var(--text-muted); white-space: nowrap;">${dataCriada}</td>
          <td style="padding: 10px;">${statusBadge}</td>
          <td style="padding: 10px; text-align: right; white-space: nowrap;">
            ${copyBtn}
            ${expirarBtn}
          </td>
        </tr>
      `;
    }).join('');
  }

  // ---------- Control Panel (Perfil do Site) ----------
  function renderAdminDashboard() {
    // Limpar ouvintes anteriores para evitar vazamentos de memória e duplicações
    pararOuvintesAdmin();

    // Ouvir histórico de keys em tempo real
    const keysRef = ref(db, 'keys');
    STATE.adminKeysListener = onValue(keysRef, (snap) => {
      const keysData = snap.val() || {};
      renderKeysHistoryTable(keysData);
    }, err => console.error("Erro ao ouvir chaves:", err));

    // Ouvir assinaturas ativas em tempo real
    const activeSubsRef = ref(db, 'stats/active_subscriptions');
    STATE.adminSubscriptionsListener = onValue(activeSubsRef, (snap) => {
      const subs = snap.val() || {};
      const activeCount = Object.keys(subs).length;
      const countEl = document.getElementById('admin-subscriptions-count');
      if (countEl) countEl.innerText = activeCount;
    }, err => console.error("Erro ao ouvir assinaturas ativas:", err));

    // 1. Ouvir estatísticas de visitas em tempo real
    const visitsRef = ref(db, 'stats/visitors');
    STATE.adminVisitsListener = onValue(visitsRef, (snap) => {
      const visitVal = snap.val() || 0;
      const countEl = document.getElementById('admin-visit-count');
      if (countEl) countEl.innerText = visitVal;
    }, err => console.error("Erro ao ouvir visitas:", err));

    // 2. Ouvir aparelhos únicos em tempo real
    const uniqueDevicesRef = ref(db, 'stats/unique_devices');
    STATE.adminUniqueDevicesListener = onValue(uniqueDevicesRef, (snap) => {
      const devices = snap.val() || {};
      const uniqueCount = Object.keys(devices).length;
      const uniqueEl = document.getElementById('admin-unique-devices-count');
      if (uniqueEl) uniqueEl.innerText = uniqueCount;
    }, err => console.error("Erro ao ouvir aparelhos únicos:", err));

    // 3. Ouvir sessões online em tempo real
    const onlineRef = ref(db, 'stats/online_sessions');
    STATE.adminOnlineListener = onValue(onlineRef, (snap) => {
      const onlineSessions = snap.val() || {};
      STATE.onlineSessions = onlineSessions; // Salvar para cruzamento de dados!
      
      // Filtrar sessões ativas (tolerando fuso horário e clocks skews em até 30 minutos)
      const agora = Date.now();
      const onlineCount = Object.values(onlineSessions).filter(session => {
        const lastActive = typeof session === 'object' ? (session.lastActive || 0) : session;
        return Math.abs(agora - lastActive) < 1800000; // 30 minutos de tolerância
      }).length;

      const onlineEl = document.getElementById('admin-online-count');
      if (onlineEl) onlineEl.innerText = onlineCount;

      // Se o painel de detalhes estiver aberto e for do tipo 'unique', atualizar a exibição
      // para refletir mudanças no status online/offline sem precisar fechar e abrir
      if (STATE.adminDetailPanelType === 'unique') {
        displayAdminDetailItems();
      }
    }, err => console.error("Erro ao ouvir usuários online:", err));

    // 4. Calcular estatísticas de canais ativos/manutenção
    const totalCanais = listaCanais.length;
    let maintCount = 0;
    Object.keys(STATE.maintenanceChannels || {}).forEach(k => {
      if (STATE.maintenanceChannels[k] === true) maintCount++;
    });

    const activeEl = document.getElementById('admin-active-channels');
    const maintEl = document.getElementById('admin-maint-channels');
    if (activeEl) activeEl.innerText = totalCanais - maintCount;
    if (maintEl) maintEl.innerText = maintCount;

    // 3. Renderizar a lista de canais para o painel administrativo
    const listContainer = document.getElementById('admin-channels-list');
    if (listContainer) {
      // Ordenar canais alfabeticamente
      const sortedCanais = [...listaCanais].sort((a, b) => a.nome.localeCompare(b.nome));
      const canaisAbertos = sortedCanais.filter(c => c.categoria === 'aberto');
      const canaisFechados = sortedCanais.filter(c => c.categoria === 'fechado');
      const canaisTwitch = sortedCanais.filter(c => c.categoria === 'twitch');

      const buildChannelItemHtml = (canal) => {
        const isMaint = STATE.maintenanceChannels && STATE.maintenanceChannels[canal.id] === true;
        const isHidden = STATE.hiddenChannels && STATE.hiddenChannels[canal.id] === true;
        
        let badgeText = '📺 Canal Aberto';
        if (canal.categoria === 'fechado') {
          badgeText = '🔒 Canal Fechado';
        } else if (canal.categoria === 'twitch') {
          badgeText = '🟣 Streamer Twitch';
        }

        return `
          <div class="channel-control-card">
            <!-- Header part: Logo & Name -->
            <div class="channel-control-header">
              <div class="channel-control-logo-wrapper">
                <img src="${canal.logo}" onerror="this.src='https://via.placeholder.com/80x48?text=NO+LOGO'">
              </div>
              <div class="channel-control-details">
                <h4>${canal.nome}</h4>
                <span class="channel-badge">${badgeText}</span>
              </div>
            </div>

            <!-- Actions part: Custom Buttons -->
            <div class="channel-control-actions">
              <!-- Maintenance Button -->
              <button class="admin-btn-action admin-btn-maint ${isMaint ? 'maint-active' : ''}" data-id="${canal.id}">
                🛠️ ${isMaint ? 'Em Manutenção' : 'Manutenção'}
              </button>
              <!-- Hidden Button -->
              <button class="admin-btn-action admin-btn-hide ${isHidden ? 'hide-active' : ''}" data-id="${canal.id}">
                👁️ ${isHidden ? 'Escondido' : 'Esconder'}
              </button>
            </div>
          </div>
        `;
      };

      listContainer.innerHTML = `
        <div style="margin-bottom: 25px;">
          <h4 style="margin: 0 0 16px 0; color: var(--accent); border-left: 3px solid var(--accent); padding-left: 8px; font-weight: 700; text-transform: uppercase; font-size: 0.85rem; letter-spacing: 0.5px; display: flex; justify-content: space-between;">
            <span>📺 Canais Abertos</span>
            <span style="font-size: 0.75rem; opacity: 0.8; font-weight: 500; font-family: 'Montserrat', sans-serif;">${canaisAbertos.length} no total</span>
          </h4>
          <div class="channels-sublist-group">
            ${canaisAbertos.map(buildChannelItemHtml).join('')}
          </div>
        </div>
        
        <div style="margin-bottom: 25px;">
          <h4 style="margin: 0 0 16px 0; color: #a855f7; border-left: 3px solid #a855f7; padding-left: 8px; font-weight: 700; text-transform: uppercase; font-size: 0.85rem; letter-spacing: 0.5px; display: flex; justify-content: space-between;">
            <span>🔒 Canais Fechados</span>
            <span style="font-size: 0.75rem; opacity: 0.8; font-weight: 500; font-family: 'Montserrat', sans-serif;">${canaisFechados.length} no total</span>
          </h4>
          <div class="channels-sublist-group">
            ${canaisFechados.map(buildChannelItemHtml).join('')}
          </div>
        </div>

        <div>
          <h4 style="margin: 40px 0 16px 0; color: #9146ff; border-left: 3px solid #9146ff; padding-left: 8px; font-weight: 700; text-transform: uppercase; font-size: 0.85rem; letter-spacing: 0.5px; display: flex; justify-content: space-between;">
            <span>🟣 Streamers Twitch</span>
            <span style="font-size: 0.75rem; opacity: 0.8; font-weight: 500; font-family: 'Montserrat', sans-serif;">${canaisTwitch.length} no total</span>
          </h4>
          <div class="channels-sublist-group">
            ${canaisTwitch.map(buildChannelItemHtml).join('')}
          </div>
        </div>
      `;

      // Adicionar listeners para os botões de manutenção
      listContainer.querySelectorAll('.admin-btn-maint').forEach(button => {
        button.onclick = async () => {
          const canalId = button.dataset.id;
          const isCurrentlyMaint = STATE.maintenanceChannels && STATE.maintenanceChannels[canalId] === true;
          const nextState = !isCurrentlyMaint;
          
          try {
            showToast(`${nextState ? 'Colocando em manutenção' : 'Ativando'} canal no banco de dados...`, 'info');
            await set(ref(db, `stats/maintenance_channels/${canalId}`), nextState);
            showToast(`Status do canal atualizado com sucesso!`, 'success');
          } catch (e) {
            console.error("Erro ao atualizar status do canal:", e);
            showToast("Erro ao atualizar o canal.", "error");
          }
        };
      });

      // Adicionar listeners para os botões de ocultação
      listContainer.querySelectorAll('.admin-btn-hide').forEach(button => {
        button.onclick = async () => {
          const canalId = button.dataset.id;
          const isCurrentlyHidden = STATE.hiddenChannels && STATE.hiddenChannels[canalId] === true;
          const nextState = !isCurrentlyHidden;
          
          try {
            showToast(`${nextState ? 'Ocultando' : 'Exibindo'} canal no banco de dados...`, 'info');
            await set(ref(db, `stats/hidden_channels/${canalId}`), nextState);
            showToast(`Visibilidade do canal atualizada com sucesso!`, 'success');
          } catch (e) {
            console.error("Erro ao atualizar visibilidade do canal:", e);
            showToast("Erro ao atualizar o canal.", "error");
          }
        };
      });
    }

    // Configurar cliques nos cards clicáveis (Aparelhos Únicos & Online Agora)
    const cardUnique = document.getElementById('admin-card-unique-devices');
    const cardOnline = document.getElementById('admin-card-online-now');
    const cardSubs = document.getElementById('admin-card-active-subscriptions');

    if (cardUnique) {
      cardUnique.onclick = () => toggleAdminDetailPanel('unique');
    }
    if (cardOnline) {
      cardOnline.onclick = () => toggleAdminDetailPanel('online');
    }
    if (cardSubs) {
      cardSubs.onclick = () => toggleAdminDetailPanel('subscription');
    }

    // Configurar clique para fechar o painel de detalhes
    const closeBtn = document.getElementById('admin-detail-close');
    if (closeBtn) {
      closeBtn.onclick = () => {
        if (STATE.adminDetailPanelType) {
          toggleAdminDetailPanel(STATE.adminDetailPanelType);
        }
      };
    }

    // Configurar busca no painel de detalhes
    const searchInput = document.getElementById('admin-detail-search-input');
    if (searchInput) {
      searchInput.oninput = () => filterAdminDetailResults();
    }
  }

  // ---------- Admin Details Panel Rendering & Actions ----------
  function toggleAdminDetailPanel(type) {
    const panel = document.getElementById('admin-detail-panel');
    if (!panel) return;

    const activeCardUnique = document.getElementById('admin-card-unique-devices');
    const activeCardOnline = document.getElementById('admin-card-online-now');

    if (STATE.adminDetailPanelType === type) {
      // Fechar o painel
      panel.style.display = 'none';
      STATE.adminDetailPanelType = null;
      if (activeCardUnique) activeCardUnique.classList.remove('active');
      if (activeCardOnline) activeCardOnline.classList.remove('active');
      
      // Cancelar listener do Firebase
      if (STATE.adminDetailListener) {
        STATE.adminDetailListener();
        STATE.adminDetailListener = null;
      }
      pararControleCronometroAdminSubs();
    } else {
      // Abrir/atualizar o painel
      panel.style.display = 'block';
      STATE.adminDetailPanelType = type;
      
      if (activeCardUnique) {
        if (type === 'unique') activeCardUnique.classList.add('active');
        else activeCardUnique.classList.remove('active');
      }
      if (activeCardOnline) {
        if (type === 'online') activeCardOnline.classList.add('active');
        else activeCardOnline.classList.remove('active');
      }
      
      // Limpar busca anterior
      const searchInput = document.getElementById('admin-detail-search-input');
      if (searchInput) searchInput.value = '';

      renderAdminDetailPanel(type);
    }
  }

  function renderAdminDetailPanel(type) {
    const body = document.getElementById('admin-detail-body');
    const titleEl = document.getElementById('admin-detail-title');
    const iconEl = document.getElementById('admin-detail-icon');
    const countEl = document.getElementById('admin-detail-count');
    
    if (!body) return;
    pararControleCronometroAdminSubs();

    // Mostrar indicador de carregamento
    body.innerHTML = `
      <div class="admin-detail-loading" style="padding: 40px 20px; text-align: center; color: var(--text-secondary);">
        <p>Carregando detalhes...</p>
      </div>
    `;

    // Parar listener anterior se houver
    if (STATE.adminDetailListener) {
      STATE.adminDetailListener();
      STATE.adminDetailListener = null;
    }

    if (type === 'unique') {
      if (titleEl) titleEl.innerText = "Aparelhos Únicos Registrados";
      if (iconEl) iconEl.innerText = "📱";

      const devicesRef = ref(db, 'stats/unique_devices');
      STATE.adminDetailListener = onValue(devicesRef, (snap) => {
        const devices = snap.val() || {};
        STATE.lastAdminDetailData = Object.entries(devices).map(([sid, data]) => ({
          sid,
          firstSeen: data.firstSeen || 0,
          lastActive: data.lastActive || 0,
          deviceInfo: data.deviceInfo || {},
          profileName: data.profileName || "Apenas Aparelho",
          profileAvatar: data.profileAvatar || "",
          uid: data.uid || null
        }));
        
        // Ordenar por lastActive (mais recente primeiro), depois por firstSeen
        STATE.lastAdminDetailData.sort((a, b) => (b.lastActive || b.firstSeen) - (a.lastActive || a.firstSeen));

        displayAdminDetailItems();
      }, (err) => {
        console.error("Erro ao carregar aparelhos únicos:", err);
        body.innerHTML = `<div class="admin-detail-empty"><p style="color: #ef4444;">Erro ao carregar aparelhos. Verifique as regras de segurança do Firebase.</p></div>`;
      });

    } else if (type === 'online') {
      if (titleEl) titleEl.innerText = "Usuários e Sessões Online Agora";
      if (iconEl) iconEl.innerText = "🟢";

      const onlineRef = ref(db, 'stats/online_sessions');
      STATE.adminDetailListener = onValue(onlineRef, (snap) => {
        const sessions = snap.val() || {};
        const agora = Date.now();
        STATE.lastAdminDetailData = Object.entries(sessions)
          .map(([sid, data]) => ({
            sid,
            lastActive: data.lastActive || 0,
            deviceInfo: data.deviceInfo || {},
            profileName: data.profileName || "Escolha de Perfil",
            profileAvatar: data.profileAvatar || "",
            currentlyWatching: data.currentlyWatching || null,
            uid: data.uid || null
          }))
          .filter(sess => Math.abs(agora - sess.lastActive) < 1800000); // 30 minutos de tolerância

        // Ordenar por lastActive (mais recente primeiro)
        STATE.lastAdminDetailData.sort((a, b) => b.lastActive - a.lastActive);

        displayAdminDetailItems();
      }, (err) => {
        console.error("Erro ao carregar sessões online:", err);
        body.innerHTML = `<div class="admin-detail-empty"><p style="color: #ef4444;">Erro ao carregar sessões online. Verifique as regras de segurança do Firebase.</p></div>`;
      });
    } else if (type === 'subscription') {
      if (titleEl) titleEl.innerText = "Assinaturas de Acesso Ativas";
      if (iconEl) iconEl.innerText = "🔑";

      const activeSubsRef = ref(db, 'stats/active_subscriptions');
      STATE.adminDetailListener = onValue(activeSubsRef, (snap) => {
        const subs = snap.val() || {};
        STATE.lastAdminDetailData = Object.entries(subs).map(([uid, data]) => ({
          uid,
          key: data.key,
          plan: data.plan,
          activatedAt: data.activatedAt || 0,
          expiresAt: data.expiresAt || 0,
          deviceInfo: data.deviceInfo || {},
          profileName: data.profileName || "Usuário",
          profileAvatar: data.profileAvatar || "",
          sid: data.sid || null
        }));

        // Ordenar por data de expiração mais próxima
        STATE.lastAdminDetailData.sort((a, b) => a.expiresAt - b.expiresAt);

        displayAdminDetailItems();
        iniciarControleCronometroAdminSubs();
      }, (err) => {
        console.error("Erro ao carregar assinaturas:", err);
        body.innerHTML = `<div class="admin-detail-empty"><p style="color: #ef4444;">Erro ao carregar assinaturas. Verifique as regras de segurança do Firebase.</p></div>`;
      });
    }
  }

  function displayAdminDetailItems() {
    const body = document.getElementById('admin-detail-body');
    const countEl = document.getElementById('admin-detail-count');
    const searchInput = document.getElementById('admin-detail-search-input');
    const type = STATE.adminDetailPanelType;

    if (!body || !STATE.lastAdminDetailData) return;

    const searchTerm = searchInput ? searchInput.value.trim().toLowerCase() : '';
    
    // Filtrar itens se houver busca
    const filteredItems = STATE.lastAdminDetailData.filter(item => {
      if (!searchTerm) return true;
      
      const profileName = (item.profileName || '').toLowerCase();
      const device = (item.deviceInfo.device || '').toLowerCase();
      const os = (item.deviceInfo.os || '').toLowerCase();
      const browser = (item.deviceInfo.browser || '').toLowerCase();
      const nickname = (item.deviceInfo.nickname || '').toLowerCase();
      
      return profileName.includes(searchTerm) || 
             device.includes(searchTerm) || 
             os.includes(searchTerm) || 
             browser.includes(searchTerm) || 
             nickname.includes(searchTerm);
    });

    if (countEl) countEl.innerText = filteredItems.length;

    if (filteredItems.length === 0) {
      body.innerHTML = `
        <div class="admin-detail-empty">
          <div class="empty-icon">🔍</div>
          <p>Nenhum resultado encontrado.</p>
        </div>
      `;
      return;
    }

    const agora = Date.now();

    body.innerHTML = filteredItems.map(item => {
      // 1. Verificar se está online (para 'unique', cross-referenciar com online_sessions. Para 'online', sempre online)
      let isOnline = false;
      if (type === 'online') {
        isOnline = true;
      } else {
        // Para aparelhos únicos e assinaturas, verifique se a sessão existe e é recente (30min)
        if (item.sid && STATE.onlineSessions && STATE.onlineSessions[item.sid]) {
          const lastActive = STATE.onlineSessions[item.sid].lastActive || 0;
          isOnline = Math.abs(agora - lastActive) < 1800000;
        }
      }

      // 2. Aparelho e deviceInfo formatados
      const nickHtml = item.deviceInfo.nickname ? `<strong style="color:var(--text-primary);">${item.deviceInfo.nickname}</strong> — ` : '';
      const deviceText = `${nickHtml}${item.deviceInfo.device || 'Desconhecido'} (${item.deviceInfo.os || 'Desconhecido'} — ${item.deviceInfo.browser || 'Desconhecido'})`;

      // 3. Avatar ou placeholder
      let avatarHtml = '';
      if (item.profileAvatar) {
        avatarHtml = `<img src="${item.profileAvatar}" class="admin-user-card-avatar" alt="Avatar">`;
      } else {
        avatarHtml = `<div class="admin-user-card-avatar-placeholder">👤</div>`;
      }

      // 4. Última vez conectado / firstSeen
      let timeText = '';
      if (isOnline) {
        timeText = 'Ativo agora';
      } else {
        const timeToCheck = item.lastActive || item.firstSeen;
        if (timeToCheck) {
          timeText = `Conectado em: ${new Date(timeToCheck).toLocaleString('pt-BR')}`;
        } else {
          timeText = 'Sem registros de atividade';
        }
      }

      // 5. O que está assistindo (se online e estiver assistindo)
      let watchingHtml = '';
      let currentWatching = item.currentlyWatching;
      if (type === 'unique' && isOnline && STATE.onlineSessions && STATE.onlineSessions[item.sid]) {
        currentWatching = STATE.onlineSessions[item.sid].currentlyWatching;
      }

      if (isOnline && currentWatching && currentWatching.title) {
        let watchTitle = currentWatching.title;
        if (currentWatching.type === 'serie' || currentWatching.type === 'anime') {
          const season = currentWatching.season ? `T${currentWatching.season}` : '';
          const episode = currentWatching.episode ? `E${currentWatching.episode}` : '';
          watchTitle += ` (${season}${episode})`;
        } else if (currentWatching.type === 'canal') {
          watchTitle = `Canal 24h: ${watchTitle}`;
        }
        watchingHtml = `
          <div class="admin-watching-badge">
            <span class="watching-dot"></span>
            <div class="watching-info">
              <span class="watching-label">Assistindo agora</span>
              <span class="watching-title" title="${watchTitle}">${watchTitle}</span>
            </div>
          </div>
        `;
      }

      // 6. Detalhes específicos por aba e botões de ação
      if (type === 'subscription') {
        const remaining = item.expiresAt - agora;
        let timeRemainingText = '';
        if (remaining <= 0) {
          timeRemainingText = 'Expirado';
        } else {
          const dias = Math.floor(remaining / (24 * 60 * 60 * 1000));
          const horas = Math.floor((remaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
          const minutos = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
          timeRemainingText = `${dias}d ${horas}h ${minutos}m restantes`;
        }

        const detailsHtml = `
          <div class="admin-user-card-details">
            <div class="admin-user-card-detail-item">
              <span class="detail-label">Key:</span>
              <code style="font-family: monospace; color:#fff; font-weight:700;">${item.key}</code>
            </div>
            <div class="admin-user-card-detail-item">
              <span class="detail-label">Plano:</span>
              <span style="color:#a855f7; font-weight:700; text-transform:capitalize;">${item.plan}</span>
            </div>
            <div class="admin-user-card-detail-item">
              <span class="detail-label">Ativado em:</span>
              <span>${new Date(item.activatedAt).toLocaleString('pt-BR')}</span>
            </div>
            <div class="admin-user-card-detail-item">
              <span class="detail-label">Validade:</span>
              <span class="admin-sub-countdown" data-expires="${item.expiresAt}" style="${remaining <= 0 ? 'color:#ef4444; font-weight:700;' : ''}">${timeRemainingText}</span>
            </div>
          </div>
        `;

        const deslogarBtn = `<button class="admin-btn-kick" onclick="window.adminDeslogarSessaoClick('${item.uid}', '${item.sid}')">🔌 Deslogar</button>`;
        const revogarBtn = `<button class="admin-btn-revoke" onclick="window.adminRevogarAssinaturaClick('${item.uid}', '${item.key}')">🔑 Revogar</button>`;
        const banirBtn = `<button class="admin-btn-ban" onclick="window.adminBanirDispositivoClick('${item.sid}', '${item.uid}', '${encodeURIComponent(JSON.stringify(item.deviceInfo))}')">🚫 Banir</button>`;

        return `
          <div class="admin-user-card" id="admin-user-card-${item.uid}">
            <div class="admin-user-card-header">
              <div class="admin-user-card-info">
                ${avatarHtml}
                <div class="admin-user-card-text">
                  <h4>${item.profileName}</h4>
                  <p title="${deviceText}">${deviceText}</p>
                </div>
              </div>
              <div class="admin-user-card-status ${isOnline ? 'online' : 'offline'}">
                <span class="status-dot"></span>
                <span>${isOnline ? 'Online' : 'Offline'}</span>
              </div>
            </div>
            ${detailsHtml}
            ${watchingHtml}
            <div class="admin-user-card-actions">
              ${item.sid ? deslogarBtn : ''}
              ${revogarBtn}
              ${banirBtn}
            </div>
          </div>
        `;
      }

      // Default (unique / online)
      const deslogarBtn = `<button class="admin-btn-kick" onclick="window.adminDeslogarSessaoClick('${item.uid}', '${item.sid}')">🔌 Deslogar</button>`;
      const banirBtn = `<button class="admin-btn-ban" onclick="window.adminBanirDispositivoClick('${item.sid}', '${item.uid}', '${encodeURIComponent(JSON.stringify(item.deviceInfo))}')">🚫 Banir</button>`;

      return `
        <div class="admin-user-card" id="admin-user-card-${item.sid}">
          <div class="admin-user-card-header">
            <div class="admin-user-card-info">
              ${avatarHtml}
              <div class="admin-user-card-text">
                <h4>${item.profileName}</h4>
                <p title="${deviceText}">${deviceText}</p>
              </div>
            </div>
            <div class="admin-user-card-status ${isOnline ? 'online' : 'offline'}">
              <span class="status-dot"></span>
              <span>${isOnline ? 'Online' : 'Offline'}</span>
            </div>
          </div>
          <div class="admin-user-card-details">
            <div class="admin-user-card-detail-item">
              <span class="detail-label">Atividade:</span>
              <span>${timeText}</span>
            </div>
            ${item.firstSeen ? `
            <div class="admin-user-card-detail-item">
              <span class="detail-label">Registrado:</span>
              <span>${new Date(item.firstSeen).toLocaleDateString('pt-BR')}</span>
            </div>` : ''}
          </div>
          ${watchingHtml}
          <div class="admin-user-card-actions">
            ${deslogarBtn}
            ${banirBtn}
          </div>
        </div>
      `;
    }).join('');
  }

  function filterAdminDetailResults() {
    displayAdminDetailItems();
  }

  async function adminDeslogarSessao(uid, sid) {
    if (!uid || !sid) return;
    try {
      showToast("Desconectando aparelho...", "info");
      // 1. Marcar a sessão como revogada para o cliente detectar
      const sessionRef = ref(db, `users/${uid}/sessions/${sid}`);
      await update(sessionRef, { revoked: true });
      
      // 2. Remover de online_sessions
      const onlineRef = ref(db, `stats/online_sessions/${sid}`);
      await remove(onlineRef);
      
      showToast("Aparelho desconectado com sucesso!", "success");
    } catch (err) {
      console.error("Erro ao desconectar aparelho:", err);
      showToast("Erro ao desconectar aparelho.", "error");
    }
  }

  async function adminBanirDispositivo(sid, deviceInfo, uid) {
    if (!sid) return;
    try {
      showToast("Banindo aparelho...", "info");
      // 1. Adicionar ao nó de banidos
      const banRef = ref(db, `stats/banned_devices/${sid}`);
      await set(banRef, {
        bannedAt: Date.now(),
        deviceInfo: deviceInfo || {},
        uid: uid || null
      });
      
      // 2. Se tiver uid, deslogar a sessão ativa
      if (uid && uid !== "null" && uid !== "undefined") {
        const sessionRef = ref(db, `users/${uid}/sessions/${sid}`);
        await update(sessionRef, { revoked: true });
      }
      
      // 3. Remover de online_sessions e unique_devices
      const onlineRef = ref(db, `stats/online_sessions/${sid}`);
      await remove(onlineRef);
      
      const uniqueDeviceRef = ref(db, `stats/unique_devices/${sid}`);
      await remove(uniqueDeviceRef);
      
      showToast("Aparelho banido com sucesso!", "success");
    } catch (err) {
      console.error("Erro ao banir aparelho:", err);
      showToast("Erro ao banir aparelho.", "error");
    }
  }

  async function verificarDispositivoBanido() {
    if (localStorage.getItem('darkflix_banned') === 'true') {
      bloquearAcessoBanido();
      return true;
    }

    const sid = obterSessionId();
    if (!sid) return false;
    
    try {
      const banRef = ref(db, `stats/banned_devices/${sid}`);
      const snap = await get(banRef);
      if (snap.exists()) {
        localStorage.setItem('darkflix_banned', 'true');
        bloquearAcessoBanido();
        return true;
      }
    } catch (e) {
      console.warn("Erro ao verificar dispositivo banido:", e);
    }
    return false;
  }

  function bloquearAcessoBanido() {
    showToast("🚫 Este aparelho foi banido da plataforma.", "error");
    pararHeartbeatSessao();
    
    // Deslogar silenciosamente
    signOut(auth).catch(() => {});
    localStorage.removeItem('darkflix_active_profile_id');
    localStorage.removeItem('darkflix_session_id');
    localStorage.removeItem('darkflix_device_nickname');
    
    document.body.innerHTML = `
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; background: #0a0a0a; color: #fff; font-family: 'Montserrat', sans-serif; text-align: center; padding: 20px;">
        <h1 style="color: #e50914; font-size: 3rem; margin-bottom: 20px; font-weight: 800;">Aparelho Banido</h1>
        <p style="font-size: 1.2rem; color: #aaa; max-width: 500px; line-height: 1.6;">Este dispositivo foi banido da plataforma pelo administrador. Se você acha que isso é um erro, entre em contato com o suporte.</p>
      </div>
    `;
  }

  // Expor handlers globais para os botões com strings de onclick
  window.adminDeslogarSessaoClick = (uid, sid) => {
    if (uid === "null" || !uid || uid === "undefined") {
      showToast("Não é possível deslogar: Usuário não identificado.", "error");
      return;
    }
    if (confirm("Tem certeza que deseja deslogar este aparelho? O usuário será desconectado imediatamente.")) {
      adminDeslogarSessao(uid, sid);
    }
  };

  window.adminBanirDispositivoClick = (sid, uid, deviceInfoEscaped) => {
    let deviceInfo = {};
    try {
      deviceInfo = JSON.parse(decodeURIComponent(deviceInfoEscaped));
    } catch (e) {
      console.warn("Erro ao fazer parse das informações do aparelho para banimento:", e);
    }
    const realUid = (uid === "null" || !uid || uid === "undefined") ? null : uid;
    if (confirm("⚠️ TEM CERTEZA? Banir este aparelho impedirá qualquer novo login ou acesso a partir deste dispositivo!")) {
      adminBanirDispositivo(sid, deviceInfo, realUid);
    }
  };

  // ---------- Subscription & Key System Functions ----------
  async function verificarAssinaturaUsuario(user) {
    if (!user || (user.email && user.email.toLowerCase() === 'indiocrys15@gmail.com')) {
      return true; // Admin has free access
    }

    try {
      const subRef = ref(db, `users/${user.uid}/subscription`);
      const snap = await get(subRef);
      if (snap.exists()) {
        const sub = snap.val();
        const agora = Date.now();
        if (sub && sub.expiresAt && agora < sub.expiresAt) {
          STATE.subscription = sub;
          return true; // Active!
        }
      }
    } catch (e) {
      console.warn("Erro ao verificar assinatura do usuário:", e);
    }
    
    STATE.subscription = null;
    navigateTo('activation');
    return false;
  }

  async function ativarContaComKey(keyString) {
    if (!STATE.currentUser && auth.currentUser) {
      STATE.currentUser = auth.currentUser;
    }

    if (!STATE.currentUser) {
      showToast("Erro: Você precisa estar logado para ativar uma key.", "error");
      return;
    }

    try {
      showToast("Validando key...", "info");
      const keyRef = ref(db, `keys/${keyString}`);
      const snap = await get(keyRef);
      
      if (!snap.exists()) {
        showToast("❌ Key inválida ou inexistente.", "error");
        return;
      }

      const keyData = snap.val();
      if (keyData.revoked === true || keyData.expired === true) {
        showToast("❌ Esta key foi expirada ou revogada pelo administrador.", "error");
        return;
      }
      if (keyData.activated === true) {
        showToast("❌ Esta key já foi ativada em outra conta.", "error");
        return;
      }

      const agora = Date.now();
      let durationMs = 30 * 24 * 60 * 60 * 1000; // Mensal padrão
      
      const plan = keyData.plan || 'mensal';
      if (plan === 'teste') durationMs = 3 * 60 * 60 * 1000; // 3 Horas
      else if (plan === 'trimestral') durationMs = 90 * 24 * 60 * 60 * 1000;
      else if (plan === 'semestral') durationMs = 180 * 24 * 60 * 60 * 1000;
      else if (plan === 'anual') durationMs = 365 * 24 * 60 * 60 * 1000;

      const expiresAt = agora + durationMs;
      
      const subInfo = {
        key: keyString,
        plan: plan,
        activatedAt: agora,
        expiresAt: expiresAt
      };

      // 1. Atualizar registro da key
      await update(keyRef, {
        activated: true,
        activatedAt: agora,
        activatedBy: STATE.currentUser.uid,
        activatedByEmail: STATE.currentUser.email || "N/A",
        expiresAt: expiresAt
      });

      // 2. Salvar na conta do usuário
      const userSubRef = ref(db, `users/${STATE.currentUser.uid}/subscription`);
      await set(userSubRef, subInfo);

      // 3. Registrar centralmente para o painel do administrador
      const info = obterInformacoesAparelho();
      const localNickname = localStorage.getItem('darkflix_device_nickname') || "";
      
      const activeSubRef = ref(db, `stats/active_subscriptions/${STATE.currentUser.uid}`);
      await set(activeSubRef, {
        key: keyString,
        uid: STATE.currentUser.uid,
        plan: plan,
        activatedAt: agora,
        expiresAt: expiresAt,
        deviceInfo: {
          device: info.device,
          os: info.os,
          browser: info.browser,
          nickname: localNickname
        },
        profileName: STATE.currentProfile ? STATE.currentProfile.name : "Novo Usuário",
        profileAvatar: STATE.currentProfile ? (STATE.currentProfile.avatar || PRESET_AVATARS[0].url) : "",
        lastActive: agora
      });

      STATE.subscription = subInfo;
      showToast("🔑 Conta ativada com sucesso! Inicializando...", "success");

      // Limpar o campo de ativação
      const keyInput = document.getElementById('activation-key-input');
      if (keyInput) keyInput.value = '';

      // Limpar códigos de sala pendentes e parâmetros da URL para evitar auto-entrar em salas indesejadas pós-ativação
      localStorage.removeItem('darkflix_pending_room_code');
      window.history.replaceState({}, document.title, window.location.pathname);

      // Recarregar a página para inicializar todos os ouvintes e fluxos com a nova assinatura
      setTimeout(() => {
        window.location.href = window.location.origin + window.location.pathname;
      }, 1500);

    } catch (err) {
      console.error("Erro ao ativar key:", err);
      showToast("Erro ao processar ativação de key.", "error");
    }
  }

  async function adminGerarNovaKey(plan) {
    if (!STATE.currentUser) {
      showToast("Erro: Usuário não autenticado.", "error");
      return;
    }
    if (STATE.currentUser.email.toLowerCase() !== 'indiocrys15@gmail.com') {
      showToast("Erro: Apenas o administrador pode gerar keys.", "error");
      return;
    }

    const qtyInput = document.getElementById('admin-key-quantity');
    let quantity = qtyInput ? parseInt(qtyInput.value) : 1;
    if (isNaN(quantity) || quantity < 1) quantity = 1;
    if (quantity > 100) quantity = 100;

    try {
      showToast(quantity === 1 ? "Gerando nova key..." : `Gerando ${quantity} novas keys...`, "info");
      
      // Formato da key: DFLX-[PLANO]-[CHARS_ALEATORIOS]
      const prefixos = {
        'teste': 'TST',
        'mensal': 'MEN',
        'trimestral': 'TRI',
        'semestral': 'SEM',
        'anual': 'ANU'
      };
      const pref = prefixos[plan] || 'MEN';
      const randChar = () => Math.random().toString(36).substring(2, 6).toUpperCase();
      
      const keysGenerated = [];
      const agora = Date.now();

      for (let i = 0; i < quantity; i++) {
        const keyString = `DFLX-${pref}-${randChar()}-${randChar()}`;
        const keyRef = ref(db, `keys/${keyString}`);
        await set(keyRef, {
          plan: plan,
          activated: false,
          generatedAt: agora
        });
        keysGenerated.push(keyString);
      }

      // Exibir na tela do admin
      const displayEl = document.getElementById('admin-generated-key-display');
      const labelEl = document.getElementById('admin-generated-key-label');
      const valEl = document.getElementById('admin-generated-key-value');
      
      if (displayEl && valEl) {
        if (keysGenerated.length === 1) {
          if (labelEl) labelEl.innerText = "Key Gerada:";
          valEl.innerText = keysGenerated[0];
          valEl.style.whiteSpace = 'normal';
        } else {
          if (labelEl) labelEl.innerText = "Keys Geradas:";
          valEl.innerText = keysGenerated.join('\n');
          valEl.style.whiteSpace = 'pre-wrap';
        }
        displayEl.style.display = 'flex';
      }

      showToast(keysGenerated.length === 1 ? "🔑 Nova key gerada e registrada com sucesso!" : `🔑 ${keysGenerated.length} novas keys geradas com sucesso!`, "success");
    } catch (err) {
      console.error("Erro ao gerar key:", err);
      showToast("Erro ao gerar key.", "error");
    }
  }

  let subscriptionCountdownInterval = null;
  let adminSubsCountdownInterval = null;

  function abrirPaginaDetalhesAssinatura() {
    if (!STATE.subscription) {
      showToast("Nenhuma assinatura ativa encontrada.", "error");
      return;
    }
    
    navigateTo('subscription-detail');
    
    const keyEl = document.getElementById('user-sub-key-display');
    const actDateEl = document.getElementById('user-sub-activation-date');
    const planEl = document.getElementById('user-sub-plan-type');
    const expDateEl = document.getElementById('user-sub-expiration-date');
    const statusEl = document.getElementById('user-sub-status-badge');
    
    if (keyEl) keyEl.innerText = STATE.subscription.key || 'N/A';
    if (actDateEl) actDateEl.innerText = STATE.subscription.activatedAt ? new Date(STATE.subscription.activatedAt).toLocaleString('pt-BR') : '--';
    if (planEl) planEl.innerText = STATE.subscription.plan || '--';
    if (expDateEl) expDateEl.innerText = STATE.subscription.expiresAt ? new Date(STATE.subscription.expiresAt).toLocaleString('pt-BR') : '--';
    if (statusEl) {
      statusEl.innerText = "Ativo";
      statusEl.style.background = "rgba(34, 197, 94, 0.15)";
      statusEl.style.color = "#22c55e";
    }

    if (subscriptionCountdownInterval) clearInterval(subscriptionCountdownInterval);
    
    function atualizarCronometro() {
      const countdownEl = document.getElementById('user-sub-countdown');
      if (!countdownEl) return;

      const agora = Date.now();
      const tempoRestante = (STATE.subscription.expiresAt || 0) - agora;
      
      if (tempoRestante <= 0) {
        countdownEl.innerText = "00d 00h 00m 00s";
        clearInterval(subscriptionCountdownInterval);
        showToast("⚠️ Sua assinatura expirou!", "error");
        navigateTo('activation');
        return;
      }
      
      const dias = Math.floor(tempoRestante / (24 * 60 * 60 * 1000));
      const horas = Math.floor((tempoRestante % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
      const minutos = Math.floor((tempoRestante % (60 * 60 * 1000)) / (60 * 1000));
      const segundos = Math.floor((tempoRestante % (60 * 1000)) / 1000);
      
      const pad = (num) => String(num).padStart(2, '0');
      countdownEl.innerText = `${pad(dias)}d ${pad(horas)}h ${pad(minutos)}m ${pad(segundos)}s`;
    }

    atualizarCronometro();
    subscriptionCountdownInterval = setInterval(atualizarCronometro, 1000);
  }

  function iniciarControleCronometroAdminSubs() {
    if (adminSubsCountdownInterval) clearInterval(adminSubsCountdownInterval);
    
    adminSubsCountdownInterval = setInterval(() => {
      const elements = document.querySelectorAll('.admin-sub-countdown');
      if (elements.length === 0) {
        pararControleCronometroAdminSubs();
        return;
      }
      
      const agora = Date.now();
      elements.forEach(el => {
        const expiresAt = parseInt(el.dataset.expires);
        if (isNaN(expiresAt)) return;
        
        const remaining = expiresAt - agora;
        if (remaining <= 0) {
          el.innerText = 'Expirado';
          el.style.color = '#ef4444';
          el.style.fontWeight = '700';
        } else {
          const dias = Math.floor(remaining / (24 * 60 * 60 * 1000));
          const horas = Math.floor((remaining % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
          const minutos = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000));
          const segundos = Math.floor((remaining % (60 * 1000)) / 1000);
          
          const pad = (num) => String(num).padStart(2, '0');
          el.innerText = `${pad(dias)}d ${pad(horas)}h ${pad(minutos)}m ${pad(segundos)}s restantes`;
        }
      });
    }, 1000);
  }

  function pararControleCronometroAdminSubs() {
    if (adminSubsCountdownInterval) {
      clearInterval(adminSubsCountdownInterval);
      adminSubsCountdownInterval = null;
    }
  }

  async function adminExpirarKey(keyString, uid) {
    if (!keyString) return;
    try {
      showToast("Expirando/invalidando key...", "info");
      
      // 1. Marcar a key como revogada/expirada no banco de dados
      const keyRef = ref(db, `keys/${keyString}`);
      await update(keyRef, {
        revoked: true,
        expired: true
      });

      // 2. Se a key já tiver sido ativada por um usuário, revogar o acesso dele imediatamente
      if (uid && uid !== "null" && uid !== "undefined" && uid !== "") {
        const userSubRef = ref(db, `users/${uid}/subscription`);
        await remove(userSubRef);

        const activeSubRef = ref(db, `stats/active_subscriptions/${uid}`);
        await remove(activeSubRef);
      }

      showToast("🔑 Key expirada e invalidada com sucesso!", "success");
    } catch (err) {
      console.error("Erro ao expirar key:", err);
      showToast("Erro ao expirar key.", "error");
    }
  }

  // Expor handlers globais adicionais
  window.adminExpirarKeyClick = (keyString, uid) => {
    const msg = (uid && uid !== "null" && uid !== "undefined" && uid !== "")
      ? "⚠️ ATENÇÃO: Esta key já está ATIVA na conta de um usuário. Ao expirar esta key, a assinatura do usuário será CANCELADA imediatamente. Deseja continuar?"
      : "Tem certeza que deseja invalidar/expirar esta key? Ela não poderá mais ser usada para ativar nenhuma conta.";
    if (confirm(msg)) {
      adminExpirarKey(keyString, uid);
    }
  };

  async function adminRevogarAssinatura(uid, key) {
    if (!uid) return;
    try {
      showToast("Revogando assinatura...", "info");
      
      // 1. Remover do usuário
      const userSubRef = ref(db, `users/${uid}/subscription`);
      await remove(userSubRef);
      
      // 2. Remover do nó central de assinaturas
      const activeSubRef = ref(db, `stats/active_subscriptions/${uid}`);
      await remove(activeSubRef);
      
      // 3. Remover a chave do banco por segurança
      if (key) {
        const keyRef = ref(db, `keys/${key}`);
        await remove(keyRef);
      }
      
      showToast("Assinatura revogada com sucesso!", "success");
    } catch (err) {
      console.error("Erro ao revogar assinatura:", err);
      showToast("Erro ao revogar assinatura.", "error");
    }
  }

  // Expor handlers globais
  window.adminRevogarAssinaturaClick = (uid, key) => {
    if (confirm("⚠️ TEM CERTEZA? Isso cancelará imediatamente a assinatura do usuário e bloqueará o seu acesso!")) {
      adminRevogarAssinatura(uid, key);
    }
  };

  // ---------- Search ----------
  async function performSearch(query) {
    const q = query.trim();
    if (STATE.currentPage === 'books') {
      const searchInput = document.getElementById('books-search-input');
      if (searchInput) searchInput.value = q;
      renderBooksPage();
      return;
    }

    if (!q) {
      navigateTo('home');
      return;
    }

    navigateTo('search');
    DOM.searchResultsTitle.innerHTML = `Buscando por: <strong>"${q}"</strong>...`;
    showLoadingSkeletons(DOM.searchResultsGrid);

    try {
      const data = await tmdbFetch('/search/multi', { query: q }).catch(() => ({ results: [] }));
      const results = (data.results || []).filter(item => item.media_type === 'movie' || item.media_type === 'tv');
      const cleanResults = results.filter(isItemCleanSearch);

      // Fora da categoria de livros, a pesquisa busca estritamente filmes, séries e animes (livros são excluídos)
      const totalCount = cleanResults.length;
      DOM.searchResultsTitle.innerHTML = `Resultados para: <strong>"${q}"</strong> (${totalCount})`;

      if (totalCount === 0) {
        DOM.searchResultsGrid.innerHTML = '';
        DOM.noResults.style.display = 'block';
      } else {
        DOM.noResults.style.display = 'none';
        DOM.searchResultsGrid.innerHTML = cleanResults.map((item, i) => createCardHTML(item, i)).join('');
        attachCardEvents(DOM.searchResultsGrid);
      }

    } catch (err) {
      console.error("Erro ao efetuar busca:", err);
      showErrorState(DOM.searchResultsGrid, "Erro ao efetuar busca. Verifique sua conexão.");
    }
  }

  // ---------- Details Modal ----------
  async function openDetail(movie) {
    if (!movie) return;
    STATE.currentMovieDetail = movie;

    stopMainHeroTrailer();

    const modal = document.getElementById('detail-modal') || DOM.detailModal;
    if (!modal) {
      console.warn("detailModal não foi encontrado na página.");
      return;
    }

    const modalHero = document.getElementById('modal-hero') || DOM.modalHero;
    const modalTitle = document.getElementById('modal-title') || DOM.modalTitle;
    const modalRating = document.getElementById('modal-rating') || DOM.modalRating;
    const modalYear = document.getElementById('modal-year') || DOM.modalYear;
    const modalDuration = document.getElementById('modal-duration') || DOM.modalDuration;
    const modalTypeBadge = document.getElementById('modal-type-badge') || DOM.modalTypeBadge;
    const modalGenres = document.getElementById('modal-genres') || DOM.modalGenres;
    const modalDescription = document.getElementById('modal-description') || DOM.modalDescription;
    const modalWatchBtn = document.getElementById('modal-watch-btn') || DOM.modalWatchBtn;
    const modalFavoriteBtn = document.getElementById('modal-favorite-btn') || DOM.modalFavoriteBtn;
    const modalSeriesSelector = document.getElementById('modal-series-selector') || DOM.modalSeriesSelector;

    const title = movie.title || movie.name || 'Sem Título';
    const rating = movie.vote_average ? movie.vote_average.toFixed(1) : 'N/A';
    const year = (movie.release_date || movie.first_air_date || '').substring(0, 4) || 'N/A';
    const type = movie.media_type || (movie.title ? 'movie' : 'tv');

    const backdropUrl = movie.backdrop_path 
      ? `https://image.tmdb.org/t/p/w780${movie.backdrop_path}` 
      : (movie.poster ? movie.poster : 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%221000%22 height=%22500%22><rect fill=%22%2312121a%22 width=%221000%22 height=%22500%22/></svg>');

    if (modalHero) modalHero.style.backgroundImage = `url("${backdropUrl}")`;
    if (modalTitle) modalTitle.textContent = title;
    if (modalRating) modalRating.textContent = rating;
    if (modalYear) modalYear.textContent = year;

    let durationLabel = '';
    if (type === 'movie') {
      durationLabel = movie.runtime ? `${Math.floor(movie.runtime / 60)}h ${movie.runtime % 60}m` : 'Filme';
      if (modalWatchBtn) modalWatchBtn.style.display = 'inline-flex';
      if (modalSeriesSelector) modalSeriesSelector.style.display = 'none';
    } else {
      durationLabel = movie.number_of_seasons ? `${movie.number_of_seasons} Temporada(s)` : 'Série';
      if (modalWatchBtn) modalWatchBtn.style.display = 'none';
      if (modalSeriesSelector) modalSeriesSelector.style.display = 'block';

      loadSeasonsDropdown(movie);
    }

    if (modalDuration) modalDuration.textContent = durationLabel;
    if (modalTypeBadge) modalTypeBadge.textContent = type === 'movie' ? 'Filme' : 'Série';

    const genreNames = movie.genres 
      ? movie.genres.map(g => g.name || g) 
      : (movie.genre_ids ? movie.genre_ids.map(id => GENRE_MAP[id] || '').filter(Boolean) : []);
    
    if (modalGenres) modalGenres.innerHTML = genreNames.map(g => `<span>${g}</span>`).join('');
    if (modalDescription) modalDescription.textContent = movie.overview || 'Sinopse indisponível em português.';

    updateFavoriteBtnState(movie.id);

    if (modalWatchBtn) {
      modalWatchBtn.onclick = () => {
        closeDetail();
        setTimeout(() => openCinema(movie.id, title, type), 300);
      };
    }

    if (modalFavoriteBtn) {
      modalFavoriteBtn.onclick = () => {
        toggleFavorite(movie);
      };
    }

    modal.style.display = 'flex';
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';

    // Auto-play trailer in modal after 1.5 seconds
    stopModalTrailer();
    STATE.modalTrailerTimeout = setTimeout(async () => {
      const trailer = await fetchTrailerUrl(movie.id, type);
      const modalEl = document.getElementById('detail-modal') || DOM.detailModal;
      const iframeEl = document.getElementById('modal-trailer-iframe') || DOM.modalTrailerIframe;
      const heroTrailerEl = document.getElementById('modal-hero-trailer') || DOM.modalHeroTrailer;
      const trailerControls = document.getElementById('modal-trailer-controls') || DOM.modalTrailerControls;

      if (trailer && modalEl && modalEl.classList.contains('active') && iframeEl && heroTrailerEl) {
        iframeEl.src = trailer;
        iframeEl.style.display = 'block';
        heroTrailerEl.classList.add('active');
        STATE.modalTrailerPlaying = true;
        STATE.modalTrailerMuted = true;
        updateTrailerControlsUI('modal', true, true);
        if (trailerControls) trailerControls.style.display = 'flex';
      }
    }, 1500);
  }

  function closeDetail() {
    stopModalTrailer();
    DOM.detailModal.classList.remove('active');
    document.body.style.overflow = '';
    STATE.currentMovieDetail = null;

    DOM.modalSeasonSelect.innerHTML = '';
    DOM.modalEpisodesList.innerHTML = '';
    DOM.modalSeriesSelector.style.display = 'none';
  }

  function stopModalTrailer() {
    if (STATE.modalTrailerTimeout) {
      clearTimeout(STATE.modalTrailerTimeout);
      STATE.modalTrailerTimeout = null;
    }
    DOM.modalHeroTrailer.classList.remove('active');
    DOM.modalTrailerIframe.src = '';
    DOM.modalTrailerIframe.style.display = 'none';
    if (DOM.modalTrailerControls) DOM.modalTrailerControls.style.display = 'none';
  }

  // ---------- Seasons & Episodes Loading ----------
  function loadSeasonsDropdown(movie) {
    const seasons = movie.seasons || [];
    if (seasons.length === 0) {
      DOM.modalSeasonSelect.innerHTML = '<option value="">Nenhuma temporada</option>';
      DOM.modalEpisodesList.innerHTML = '<div class="no-results">Nenhum episódio disponível</div>';
      return;
    }

    const regularSeasons = seasons.filter(s => s.season_number > 0);
    const displaySeasons = regularSeasons.length > 0 ? regularSeasons : seasons;

    DOM.modalSeasonSelect.innerHTML = displaySeasons.map(s => `
      <option value="${s.season_number}">${s.name || `Temporada ${s.season_number}`} (${s.episode_count} eps)</option>
    `).join('');

    const savedProgress = STATE.inProgress.find(x => Number(x.id) === Number(movie.id));
    let savedSeason = null;
    let savedEpisode = null;

    if (savedProgress && savedProgress.season) {
      savedSeason = parseInt(savedProgress.season);
      savedEpisode = parseInt(savedProgress.episode);
    }

    DOM.modalSeasonSelect.onchange = (e) => {
      const seasonNum = parseInt(e.target.value);
      const highlightEp = (savedSeason === seasonNum) ? savedEpisode : null;
      loadEpisodesList(movie.id, seasonNum, highlightEp);
    };

    if (savedSeason && displaySeasons.some(s => parseInt(s.season_number) === savedSeason)) {
      DOM.modalSeasonSelect.value = savedSeason;
      loadEpisodesList(movie.id, savedSeason, savedEpisode);
    } else {
      const firstSeasonNum = displaySeasons[0].season_number;
      loadEpisodesList(movie.id, firstSeasonNum);
    }
  }

  async function loadEpisodesList(seriesId, seasonNumber, lastWatchedEpisode = null) {
    DOM.modalEpisodesList.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--text-secondary);">
        <div style="margin: 0 auto 12px; width: 30px; height: 30px; border: 3px solid var(--accent-soft); border-top-color: var(--accent); border-radius: 50%; animation: spin 0.8s linear infinite;"></div>
        Buscando episódios...
      </div>
    `;

    try {
      const data = await tmdbFetch(`/tv/${seriesId}/season/${seasonNumber}`);
      const episodes = data.episodes || [];

      if (episodes.length === 0) {
        DOM.modalEpisodesList.innerHTML = '<div class="no-results" style="grid-column:1/-1;">Nenhum episódio lançado nesta temporada.</div>';
        return;
      }

      DOM.modalEpisodesList.innerHTML = episodes.map(ep => {
        const stillPath = ep.still_path 
          ? `https://image.tmdb.org/t/p/w300${ep.still_path}` 
          : 'data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%22300%22 height=%22168%22><rect fill=%22%2312121a%22 width=%22300%22 height=%22168%22/><text fill=%22%236a6a7a%22 font-family=%22sans-serif%22 font-size=%2214%22 x=%22150%22 y=%2284%22 text-anchor=%22middle%22>Sem Imagem</text></svg>';
        
        const epTitle = ep.name || `Episódio ${ep.episode_number}`;
        const epOverview = ep.overview || 'Descrição indisponível.';
        const airDate = ep.air_date ? new Date(ep.air_date).toLocaleDateString('pt-BR') : '';

        const isLastWatched = lastWatchedEpisode && parseInt(ep.episode_number) === parseInt(lastWatchedEpisode);
        const extraClass = isLastWatched ? ' last-watched' : '';

        return `
          <div class="episode-item${extraClass}" data-episode="${ep.episode_number}" data-season="${seasonNumber}">
            <div class="episode-thumb-wrapper">
              <img class="episode-thumb" src="${stillPath}" alt="${epTitle}" loading="lazy">
              <div class="episode-play-overlay">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              </div>
            </div>
            <div class="episode-info">
              <div class="episode-header">
                <div class="episode-title">
                  <span class="episode-number">${ep.episode_number}.</span> ${epTitle}
                </div>
                ${airDate ? `<span class="episode-airdate">${airDate}</span>` : ''}
              </div>
              <p class="episode-overview">${epOverview}</p>
            </div>
          </div>
        `;
      }).join('');

      // Click event
      DOM.modalEpisodesList.querySelectorAll('.episode-item').forEach(item => {
        item.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          const epNum = item.dataset.episode;
          const sNum = item.dataset.season;
          const seriesName = STATE.currentMovieDetail ? (STATE.currentMovieDetail.name || STATE.currentMovieDetail.title) : 'Série';
          
          setTimeout(() => {
            openCinema(seriesId, `${seriesName} — T${sNum}:E${epNum}`, 'tv', sNum, epNum);
          }, 300);
        };
      });

      if (lastWatchedEpisode) {
        setTimeout(() => {
          const activeEp = DOM.modalEpisodesList.querySelector('.episode-item.last-watched');
          if (activeEp) {
            activeEp.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 400);
      }

    } catch (err) {
      console.error("Erro carregando episódios:", err);
      DOM.modalEpisodesList.innerHTML = '<div class="no-results" style="grid-column:1/-1;">Erro ao carregar episódios do TMDB.</div>';
    }
  }

  let controlsTimeout = null;

  function showCinemaControls() {
    if (!DOM.cinemaMode) return;
    
    const isLandscape = window.innerWidth > window.innerHeight && window.innerWidth <= 950;
    if (!isLandscape) {
      DOM.cinemaMode.classList.remove('controls-hidden');
      return;
    }

    DOM.cinemaMode.classList.remove('controls-hidden');
    
    if (controlsTimeout) {
      clearTimeout(controlsTimeout);
    }

    controlsTimeout = setTimeout(() => {
      if (DOM.cinemaMode.classList.contains('active') && window.innerWidth > window.innerHeight) {
        DOM.cinemaMode.classList.add('controls-hidden');
      }
    }, 3500); // Esconde após 3.5 segundos de inatividade
  }





  let activeElementCheckInterval = null;

  function iniciarInspecaoCliqueIframe() {
    if (activeElementCheckInterval) clearInterval(activeElementCheckInterval);
    activeElementCheckInterval = setInterval(() => {
      if (DOM.cinemaMode && DOM.cinemaMode.classList.contains('active')) {
        // Ignorar o foco legado do iframe anterior durante 1.8s ao abrir um novo vídeo
        if (STATE.justOpenedNewVideo) return;

        if (document.activeElement === DOM.cinemaIframe) {
          esconderMascarasCinema();
        }
      }
    }, 200);
  }

  function esconderMascarasCinema() {
    if (DOM.cinemaTopLeftMask) {
      DOM.cinemaTopLeftMask.classList.add('hidden-mask');
      DOM.cinemaTopLeftMask.style.setProperty('display', 'none', 'important');
    }
    if (DOM.cinemaTopRightMask) {
      DOM.cinemaTopRightMask.classList.add('hidden-mask');
      DOM.cinemaTopRightMask.style.setProperty('display', 'none', 'important');
    }
  }

  function mostrarMascarasCinema() {
    // Forçar exibição visível das máscaras
    if (DOM.cinemaTopLeftMask) {
      DOM.cinemaTopLeftMask.classList.remove('hidden-mask');
      DOM.cinemaTopLeftMask.style.setProperty('display', 'flex', 'important');
    }
    if (DOM.cinemaTopRightMask) {
      DOM.cinemaTopRightMask.classList.remove('hidden-mask');
      DOM.cinemaTopRightMask.style.setProperty('display', 'flex', 'important');
    }

    // Bloquear temporariamente a inspecao para o novo video abrir obrigatoriamente com a mascara
    STATE.justOpenedNewVideo = true;
    if (STATE.newVideoResetTimer) clearTimeout(STATE.newVideoResetTimer);
    STATE.newVideoResetTimer = setTimeout(() => {
      STATE.justOpenedNewVideo = false;
    }, 1800);

    iniciarInspecaoCliqueIframe();
  }

  // Ouvinte de foco e movimento de mouse para restaurar máscaras se o usuário voltar para a tela de Selecionar Áudio (apenas servidores MyEmbed)
  window.addEventListener('focus', () => {
    if (DOM.cinemaMode && DOM.cinemaMode.classList.contains('active')) {
      const srv = getCinemaServerById(STATE.activeServerId);
      if (srv && srv.usesMasks) {
        mostrarMascarasCinema();
      }
    }
  });

  window.addEventListener('blur', () => {
    if (DOM.cinemaMode && DOM.cinemaMode.classList.contains('active')) {
      esconderMascarasCinema();
    }
  });

  // ========== Seletor de Servidor Reserva (Cinema Player) ==========
  const CINEMA_SERVERS = [
    {
      id: 'myembed_shop',
      label: 'MyEmbed',
      tag: 'PT-BR',
      usesMasks: true,
      types: ['movie', 'tv'],
      buildUrl: ({ tmdbId, type, season, episode, elapsedSeconds }) => {
        const startParam = elapsedSeconds ? `&start=${elapsedSeconds}&t=${elapsedSeconds}&time=${elapsedSeconds}` : '';
        if (Number(tmdbId) === 128456) return `https://myembed.shop/serie/128456/1/1?autoplay=1${startParam}`;
        if (type === 'movie') return `https://myembed.shop/filme/${tmdbId}?autoplay=1${startParam}`;
        return `https://myembed.shop/serie/${tmdbId}/${season || 1}/${episode || 1}?autoplay=1${startParam}`;
      }
    },
    {
      id: 'watchplay_direct',
      label: 'WatchPlay',
      tag: 'DUB',
      usesMasks: false,
      types: ['movie'],
      buildUrl: ({ tmdbId }) => `https://v2.watchplay.shop/movie/${tmdbId}`
    },
    {
      id: 'myembed_biz',
      label: 'Espelho .biz',
      tag: 'PT-BR',
      usesMasks: true,
      types: ['movie', 'tv'],
      buildUrl: ({ tmdbId, type, season, episode, elapsedSeconds }) => {
        const startParam = elapsedSeconds ? `&start=${elapsedSeconds}&t=${elapsedSeconds}&time=${elapsedSeconds}` : '';
        if (Number(tmdbId) === 128456) return `https://myembed.biz/serie/128456/1/1?autoplay=1${startParam}`;
        if (type === 'movie') return `https://myembed.biz/filme/${tmdbId}?autoplay=1${startParam}`;
        return `https://myembed.biz/serie/${tmdbId}/${season || 1}/${episode || 1}?autoplay=1${startParam}`;
      }
    },
    {
      id: 'twoembed',
      label: '2Embed',
      tag: 'Global',
      usesMasks: false,
      types: ['movie', 'tv'],
      buildUrl: ({ tmdbId, type, season, episode }) => {
        if (type === 'movie') return `https://www.2embed.cc/embed/${tmdbId}`;
        return `https://www.2embed.cc/embedtv/${tmdbId}&s=${season || 1}&e=${episode || 1}`;
      }
    }
  ];

  function getAvailableCinemaServers(type) {
    return CINEMA_SERVERS.filter(s => s.types.includes(type === 'movie' ? 'movie' : 'tv'));
  }

  function getCinemaServerById(id) {
    return CINEMA_SERVERS.find(s => s.id === id) || CINEMA_SERVERS[0];
  }

  function updateCinemaWvcLink(tmdbId, type, season, episode, elapsedSeconds, title, serverId) {
    const cinemaWvcBtn = document.getElementById('cinema-wvc-btn');
    if (!cinemaWvcBtn) return;
    const srv = getCinemaServerById(serverId);
    const wvcUrl = srv.buildUrl({ tmdbId, type, season, episode, elapsedSeconds: elapsedSeconds || 0 });
    cinemaWvcBtn.href = `wvc-x-callback://open?url=${encodeURIComponent(wvcUrl)}&title=${encodeURIComponent(title || '')}`;
  }

  function applyCinemaServer(serverId, opts) {
    const srv = getCinemaServerById(serverId);
    STATE.activeServerId = srv.id;

    const embedUrl = srv.buildUrl({
      tmdbId: opts.tmdbId,
      type: opts.type,
      season: opts.season,
      episode: opts.episode,
      elapsedSeconds: opts.elapsedSeconds || 0
    });

    if (DOM.cinemaIframe) {
      DOM.cinemaIframe.src = embedUrl;
    }
    if (DOM.cinemaExternalBtn) {
      DOM.cinemaExternalBtn.href = embedUrl;
    }
    updateCinemaWvcLink(opts.tmdbId, opts.type, opts.season, opts.episode, opts.elapsedSeconds || 0, opts.title, srv.id);

    if (srv.usesMasks) {
      mostrarMascarasCinema();
      iniciarInspecaoCliqueIframe();
    } else {
      esconderMascarasCinema();
    }

    if (DOM.cinemaServerButtons) {
      DOM.cinemaServerButtons.querySelectorAll('.cinema-server-btn').forEach(btn => {
        const isActive = btn.dataset.serverId === srv.id;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      });
    }

    if (!opts.silent) {
      showToast(`Trocado para servidor ${srv.label} (${srv.tag})`, 'info');
    }
    return embedUrl;
  }

  function renderCinemaServerSelector(type, activeServerId) {
    if (!DOM.cinemaServerBar || !DOM.cinemaServerButtons) return;
    const servers = getAvailableCinemaServers(type);
    DOM.cinemaServerButtons.innerHTML = '';

    servers.forEach((srv, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cinema-server-btn' + (srv.id === activeServerId ? ' active' : '');
      btn.dataset.serverId = srv.id;
      btn.setAttribute('aria-pressed', srv.id === activeServerId ? 'true' : 'false');
      btn.innerHTML = `<span>${idx + 1}. ${srv.label}</span><span class="cinema-server-tag">${srv.tag}</span>`;
      btn.addEventListener('click', () => {
        const item = STATE.currentWatchItem;
        if (!item || item.type === 'canal') return;
        const elapsedNow = (item.initialElapsedTime || 0) + Math.round((Date.now() - (STATE.watchStart || Date.now())) / 1000);
        applyCinemaServer(srv.id, {
          tmdbId: item.id,
          type: item.type,
          season: item.season,
          episode: item.episode,
          elapsedSeconds: Math.max(0, elapsedNow),
          title: item.title,
          silent: false
        });
      });
      DOM.cinemaServerButtons.appendChild(btn);
    });

    DOM.cinemaServerBar.style.display = 'flex';
  }

  // Universal postMessage listener for iframe video players (PlayerJS, JWPlayer, HTML5, WarezCDN, MyEmbed, etc.)
  window.addEventListener('message', (e) => {
    if (!e || !e.data) return;
    esconderMascarasCinema();
  });

  // ---------- Next Episode Feature (Button below Player) ----------
  function resetNextEpisodeUI() {
    STATE.nextEpisodeInfo = null;
    if (DOM.cinemaNextEpBtn) {
      DOM.cinemaNextEpBtn.style.display = 'none';
      DOM.cinemaNextEpBtn.title = '';
    }
  }

  function playNextEpisode() {
    if (!STATE.nextEpisodeInfo) return;
    const next = STATE.nextEpisodeInfo;
    resetNextEpisodeUI();

    // Sinaliza troca direta de episódio para preservar sequência de maratona
    STATE._advancingEpisode = true;

    showToast(`🍿 Iniciando: T${next.season}:E${next.episode} — ${next.title}`, 'info');

    const newTitle = `${next.seriesName} — T${next.season}:E${next.episode}`;
    openCinema(next.tmdbId, newTitle, 'tv', next.season, next.episode);
  }

  async function setupNextEpisodeTracker(tmdbId, currentTitle, seasonNum, episodeNum) {
    if (!seasonNum || !episodeNum) return;
    const sNum = parseInt(seasonNum);
    const epNum = parseInt(episodeNum);
    STATE.nextEpisodeInfo = null;

    try {
      // 1. Fetch current season data to find next episode
      const currentSeasonData = await tmdbFetch(`/tv/${tmdbId}/season/${sNum}`);
      const episodes = currentSeasonData.episodes || [];

      // Check if next episode exists in current season
      const nextEpObj = episodes.find(e => parseInt(e.episode_number) === epNum + 1);
      
      let seriesName = '';
      if (currentTitle.includes('—')) {
        seriesName = currentTitle.split('—')[0].trim();
      } else if (currentTitle.includes('-')) {
        seriesName = currentTitle.split('-')[0].trim();
      } else if (STATE.currentMovieDetail) {
        seriesName = STATE.currentMovieDetail.name || STATE.currentMovieDetail.title || 'Série';
      } else {
        seriesName = 'Série';
      }

      if (nextEpObj) {
        // Next episode in the same season
        STATE.nextEpisodeInfo = {
          tmdbId: tmdbId,
          seriesName: seriesName,
          season: sNum,
          episode: epNum + 1,
          title: nextEpObj.name || `Episódio ${epNum + 1}`
        };
      } else {
        // Last episode of the season! Check if next season exists
        try {
          const nextSeasonData = await tmdbFetch(`/tv/${tmdbId}/season/${sNum + 1}`);
          const nextSeasonEpisodes = nextSeasonData.episodes || [];
          if (nextSeasonEpisodes.length > 0) {
            const firstEpNextSeason = nextSeasonEpisodes[0];
            STATE.nextEpisodeInfo = {
              tmdbId: tmdbId,
              seriesName: seriesName,
              season: sNum + 1,
              episode: 1,
              title: firstEpNextSeason.name || `Episódio 1`
            };
          }
        } catch (err) {
          STATE.nextEpisodeInfo = null;
        }
      }

      // If next episode is available, display the "Próximo Episódio" button below the embed
      if (STATE.nextEpisodeInfo && DOM.cinemaMode && DOM.cinemaMode.classList.contains('active')) {
        if (DOM.cinemaNextEpBtn) {
          DOM.cinemaNextEpBtn.style.display = 'inline-flex';
          DOM.cinemaNextEpBtn.title = `Próximo: T${STATE.nextEpisodeInfo.season}:E${STATE.nextEpisodeInfo.episode} — ${STATE.nextEpisodeInfo.title}`;
        }
      }
    } catch (e) {
      console.warn("Erro ao buscar próximo episódio:", e);
    }
  }

  // ---------- Cinema Player Mode ----------
  function openCinema(tmdbId, title, type, season = null, episode = null) {
    // Remover foco de elementos anteriores para não carregar iframe focado
    try {
      if (DOM.cinemaIframe && DOM.cinemaIframe.blur) DOM.cinemaIframe.blur();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    } catch (e) {}

    // Garantir exibição visível das máscaras ao carregar o novo vídeo
    if (type !== 'canal') {
      mostrarMascarasCinema();
    } else {
      esconderMascarasCinema();
    }

    // Reset cinema iframe custom styles for YouTube channels
    if (DOM.cinemaIframe) {
      DOM.cinemaIframe.style.transform = '';
      DOM.cinemaIframe.style.transformOrigin = '';
    }

    if (STATE.watchInterval) {
      clearInterval(STATE.watchInterval);
      STATE.watchInterval = null;
    }

    // Reset next episode UI
    resetNextEpisodeUI();

    // Load existing progress from memory
    const existingProgress = STATE.inProgress.find(x => Number(x.id) === Number(tmdbId));
    let initialElapsedTime = 0;
    
    if (existingProgress) {
      if (type === 'tv') {
        if (parseInt(existingProgress.season) === parseInt(season) && parseInt(existingProgress.episode) === parseInt(episode)) {
          initialElapsedTime = existingProgress.elapsedTime || 0;
        }
      } else {
        initialElapsedTime = existingProgress.elapsedTime || 0;
      }
    }

    if (initialElapsedTime > 0) {
      const minutes = Math.floor(initialElapsedTime / 60);
      const seconds = initialElapsedTime % 60;
      showToast(`🍿 Progresso salvo: ${minutes}m ${seconds}s. Se o player iniciar do início, basta arrastar a barra para este ponto!`, 'info');
    }

    // Save initial progress record in Firebase if not existing
    const runtimeMinutes = (type === 'tv') ? 45 : ((STATE.currentMovieDetail && STATE.currentMovieDetail.runtime) || 120);
    const runtimeSeconds = runtimeMinutes * 60;
    const initialPercent = Math.min(95, Math.round((initialElapsedTime / runtimeSeconds) * 100));

    if (type !== 'canal') {
      saveWatchProgress(tmdbId, title, type, {
        timestamp: Date.now(),
        type: type,
        elapsedTime: initialElapsedTime,
        percent: initialPercent || 5,
        season: season ? parseInt(season) : null,
        episode: episode ? parseInt(episode) : null
      });
    }

    // Controle de sequência de maratona (reseta apenas quando NÃO veio do botão "Próximo Episódio")
    if (!STATE._advancingEpisode) {
      STATE.sessionConsecutiveEpisodes = 0;
      STATE.sessionSeriesStreaks = {};
      STATE._sessionCreditedKeys = {};
    }
    STATE._advancingEpisode = false;

    // Capturar metadados confiáveis apenas se corresponderem ao mesmo ID assistido
    const matchingDetail = (STATE.currentMovieDetail && Number(STATE.currentMovieDetail.id) === Number(tmdbId))
      ? STATE.currentMovieDetail
      : null;
    const cachedMeta = STATE.watchMetaCache[`${type}_${tmdbId}`] || matchingDetail || null;

    // Start watch tracker state
    STATE.watchStart = Date.now();
    STATE.currentWatchItem = {
      id: tmdbId,
      title: title,
      type: type,
      season: season ? parseInt(season) : null,
      episode: episode ? parseInt(episode) : null,
      initialElapsedTime: initialElapsedTime,
      runtimeSeconds: runtimeSeconds,
      meta: cachedMeta,
      pageAtStart: STATE.currentPage,
      achCredited: false,
      lastMinuteRecorded: 0
    };

    // Buscar metadados oficiais do TMDB para detecção precisa (evita depender de modal aberto anteriormente)
    if (type !== 'canal' && !cachedMeta) {
      obterMetadadosMidia(tmdbId, type).then(meta => {
        if (meta && STATE.currentWatchItem && Number(STATE.currentWatchItem.id) === Number(tmdbId) && STATE.currentWatchItem.type === type) {
          STATE.currentWatchItem.meta = meta;
        }
      }).catch(() => {});
    }

    // Track progress every 15 seconds
    STATE.watchInterval = setInterval(() => {
      if (DOM.cinemaMode.classList.contains('active') && STATE.currentWatchItem) {
        const elapsedSeconds = Math.round((Date.now() - STATE.watchStart) / 1000);
        const totalElapsed = STATE.currentWatchItem.initialElapsedTime + elapsedSeconds;
        const cappedElapsed = Math.min(STATE.currentWatchItem.runtimeSeconds - 10, totalElapsed);
        const percent = Math.min(95, Math.round((cappedElapsed / STATE.currentWatchItem.runtimeSeconds) * 100));

        if (STATE.currentWatchItem.type !== 'canal') {
          saveWatchProgress(STATE.currentWatchItem.id, STATE.currentWatchItem.title, STATE.currentWatchItem.type, {
            timestamp: Date.now(),
            type: STATE.currentWatchItem.type,
            elapsedTime: cappedElapsed,
            percent: percent,
            season: STATE.currentWatchItem.season,
            episode: STATE.currentWatchItem.episode
          });

          // Avaliar conquistas e estatísticas reais a partir de 30s de reprodução ativa
          if (elapsedSeconds >= 30) {
            avaliarConquistasReproducao(STATE.currentWatchItem, elapsedSeconds);
          }
        } else if (elapsedSeconds >= 60 && !STATE.currentWatchItem.achCredited) {
          STATE.currentWatchItem.achCredited = true;
          registrarCanalConquista(STATE.currentWatchItem.id);
        }
      }
    }, 15000);

    // If TV series episode, prepare next episode detection
    if (type === 'tv' && season && episode) {
      setupNextEpisodeTracker(tmdbId, title, season, episode);
    }

    const tempMovieDetail = STATE.currentMovieDetail;
    stopMainHeroTrailer();
    closeDetail();
    if (tempMovieDetail) {
      STATE.currentMovieDetail = tempMovieDetail;
    }

    DOM.cinemaTitle.textContent = title;
    
    // ===== Player Setup: Canal ao Vivo, Watch Party, ou Individual =====
    DOM.cinemaVideo.style.display = 'none';
    DOM.cinemaVideo.src = '';

    if (type === 'canal') {
      // Canal ao vivo: usar Clappr ou YouTube embed diretamente no cinema mode
      DOM.cinemaIframe.style.display = 'none';
      DOM.cinemaIframe.src = '';
      DOM.cinemaBlockerTop.style.display = 'none';
      if (DOM.cinemaTopLeftMask) DOM.cinemaTopLeftMask.style.setProperty('display', 'none', 'important');
      if (DOM.cinemaTopRightMask) DOM.cinemaTopRightMask.style.setProperty('display', 'none', 'important');

      const canal = listaCanais.find(c => c.id === tmdbId);
      if (canal) {
        if (window.cinemaClapprPlayer) {
          try { window.cinemaClapprPlayer.destroy(); } catch(e){}
          window.cinemaClapprPlayer = null;
        }
        let clapprCont = document.getElementById('cinema-clappr-player');
        if (clapprCont) {
          clapprCont.innerHTML = '';
          clapprCont.style.display = 'none';
        }

        const isYoutube = canal.url.includes('youtube.com/') || canal.url.includes('youtu.be/');
        const isTwitch = canal.url.includes('twitch.tv/');

        if (isTwitch) {
          const twitchChannel = extrairCanalTwitch(canal.url);
          if (twitchChannel) {
            const embedUrl = getTwitchEmbedUrl(twitchChannel);
            DOM.cinemaIframe.src = embedUrl;
            DOM.cinemaIframe.style.display = 'block';
            DOM.cinemaIframe.style.transform = '';
            DOM.cinemaIframe.style.transformOrigin = '';
            DOM.cinemaBlockerTop.style.display = 'none';
            if (DOM.cinemaExternalBtn) {
              DOM.cinemaExternalBtn.href = `https://www.twitch.tv/${twitchChannel}`;
            }
          }
        } else if (isYoutube) {
          const embedUrl = getYoutubeEmbedUrl(canal.url);
          DOM.cinemaIframe.src = embedUrl;
          DOM.cinemaIframe.style.display = 'block';
          DOM.cinemaIframe.style.transform = 'scale(1.08)';
          DOM.cinemaIframe.style.transformOrigin = 'center';
          DOM.cinemaBlockerTop.style.display = 'none';
          if (DOM.cinemaExternalBtn) {
            DOM.cinemaExternalBtn.href = embedUrl;
          }
        } else {
          if (!clapprCont) {
            clapprCont = document.createElement('div');
            clapprCont.id = 'cinema-clappr-player';
            clapprCont.style.cssText = 'width:100%;height:100%;position:absolute;inset:0;z-index:1;';
            document.querySelector('.cinema-player').appendChild(clapprCont);
          }
          clapprCont.style.display = 'block';

          window.cinemaClapprPlayer = new Clappr.Player({
            source: canal.url,
            parentId: '#cinema-clappr-player',
            autoPlay: true,
            width: '100%',
            height: '100%',
            hlsjsConfig: {
              enableWebVTT: false,
              enableCEA708Captions: false,
              renderTextTracksNatively: false
            }
          });
        }
      }
    } else {
      // Limpar Clappr se existir de uma sessão anterior de canal
      if (window.cinemaClapprPlayer) {
        try { window.cinemaClapprPlayer.destroy(); } catch(e){}
        window.cinemaClapprPlayer = null;
      }
      const clapprCont = document.getElementById('cinema-clappr-player');
      if (clapprCont) { clapprCont.innerHTML = ''; clapprCont.style.display = 'none'; }

      // Garantir servidor válido para o tipo de mídia atual (WatchPlay direto funciona apenas para filmes)
      const availableServers = getAvailableCinemaServers(type);
      const preferredId = STATE.activeServerId || 'myembed_shop';
      const initialServer = availableServers.find(s => s.id === preferredId) || availableServers[0];
      STATE.activeServerId = initialServer.id;

      renderCinemaServerSelector(type, initialServer.id);
      const embedUrl = applyCinemaServer(initialServer.id, {
        tmdbId,
        type,
        season,
        episode,
        elapsedSeconds: initialElapsedTime,
        title,
        silent: true
      });

      DOM.cinemaIframe.style.display = 'block';
      DOM.cinemaIframe.style.transform = '';
      DOM.cinemaIframe.style.transformOrigin = '';
      DOM.cinemaBlockerTop.style.display = 'none';

      // Ao mover o cursor para o topo do player em servidores MyEmbed, restaura as máscaras se não estiver em foco
      const playerContainer = document.querySelector('.cinema-player');
      if (playerContainer) {
        playerContainer.onmousemove = (e) => {
          const srv = getCinemaServerById(STATE.activeServerId);
          if (!srv || !srv.usesMasks) return;
          const rect = playerContainer.getBoundingClientRect();
          const relativeY = e.clientY - rect.top;
          if (relativeY >= 0 && relativeY <= 70 && document.activeElement !== DOM.cinemaIframe) {
            mostrarMascarasCinema();
          }
        };
      }

      if (DOM.cinemaExternalBtn && embedUrl) {
        DOM.cinemaExternalBtn.href = embedUrl;
      }
    }

    // Web Video Cast link (WarezCDN saiu do ar; usa servidor ativo)
    if (type !== 'canal') {
      updateCinemaWvcLink(tmdbId, type, season, episode, initialElapsedTime, title, STATE.activeServerId || 'myembed_shop');
    } else if (DOM.cinemaServerBar) {
      DOM.cinemaServerBar.style.display = 'none';
    }

    DOM.cinemaMode.classList.add('active');
    document.body.style.overflow = 'hidden';

    // Attempt automatic native fullscreen if the screen is already in landscape orientation
    if (window.innerWidth > window.innerHeight && window.innerWidth <= 950) {
      setTimeout(() => {
        try {
          const playerWrapper = document.querySelector('.cinema-player');
          if (playerWrapper) {
            if (playerWrapper.requestFullscreen) {
              playerWrapper.requestFullscreen().catch(err => console.warn("Fullscreen request rejected:", err));
            } else if (playerWrapper.webkitRequestFullscreen) {
              playerWrapper.webkitRequestFullscreen();
            }
          }
        } catch (e) {}
      }, 500);
    }

    const activeSrv = getCinemaServerById(STATE.activeServerId || 'myembed_shop');
    if (type !== 'canal' && activeSrv) {
      showToast(`Iniciando via ${activeSrv.label}...`, 'success');
    } else if (type !== 'canal') {
      showToast('Iniciando player via MyEmbed...', 'success');
    }
    
    // Auto-initiate landscape control hiding
    showCinemaControls();
    
    // Update active session immediately with currentlyWatching movie/series
    registrarSessaoAtiva();

    // If active room and host, update content metadata in Firebase
    if (STATE.roomActive && STATE.isHost && STATE.roomCode) {
      update(ref(db, `watch_parties/${STATE.roomCode}`), {
        movieId: type === 'canal' ? tmdbId : Number(tmdbId),
        mediaType: type,
        season: season ? Number(season) : null,
        episode: episode ? Number(episode) : null,
        title: title,
        state: {
          isPlaying: true,
          currentTime: initialElapsedTime,
          lastUpdated: Date.now()
        }
      }).catch(e => console.warn("Erro ao atualizar metadados da sala:", e));
    }
  }

  function closeCinema() {
    // Save final progress
    if (STATE.watchInterval) {
      clearInterval(STATE.watchInterval);
      STATE.watchInterval = null;
    }

    if (window.activeCinemaPipWindow) {
      try {
        window.activeCinemaPipWindow.close();
      } catch (e) {}
      window.activeCinemaPipWindow = null;
    }

    if (STATE.currentWatchItem) {
      if (STATE.currentWatchItem.type !== 'canal') {
        const elapsedSeconds = Math.round((Date.now() - STATE.watchStart) / 1000);
        const totalElapsed = STATE.currentWatchItem.initialElapsedTime + elapsedSeconds;
        const cappedElapsed = Math.min(STATE.currentWatchItem.runtimeSeconds - 10, totalElapsed);
        const percent = Math.min(95, Math.round((cappedElapsed / STATE.currentWatchItem.runtimeSeconds) * 100));

        saveWatchProgress(STATE.currentWatchItem.id, STATE.currentWatchItem.title, STATE.currentWatchItem.type, {
          timestamp: Date.now(),
          type: STATE.currentWatchItem.type,
          elapsedTime: cappedElapsed,
          percent: percent,
          season: STATE.currentWatchItem.season,
          episode: STATE.currentWatchItem.episode
        });

        // Garantir que conquistas/minutos concluídos antes do próximo tick de 15s sejam salvos
        if (elapsedSeconds >= 30) {
          avaliarConquistasReproducao(STATE.currentWatchItem, elapsedSeconds);
        }
      }
      STATE.currentWatchItem = null;
    }

    resetNextEpisodeUI();
    STATE.nextEpisodeInfo = null;
    STATE.sessionConsecutiveEpisodes = 0;
    STATE.sessionSeriesStreaks = {};
    STATE._sessionCreditedKeys = {};
    STATE._advancingEpisode = false;

    DOM.cinemaMode.classList.remove('active');
    DOM.cinemaIframe.src = '';
    DOM.cinemaIframe.style.display = 'none';
    DOM.cinemaBlockerTop.style.display = 'none';
    if (DOM.cinemaServerBar) DOM.cinemaServerBar.style.display = 'none';
    esconderMascarasCinema();
    document.body.style.overflow = '';

    // Destruir Clappr player usado para Watch Party de canais
    if (window.cinemaClapprPlayer) {
      try { window.cinemaClapprPlayer.destroy(); } catch(e){}
      window.cinemaClapprPlayer = null;
    }
    const clapprCont = document.getElementById('cinema-clappr-player');
    if (clapprCont) {
      clapprCont.innerHTML = '';
      clapprCont.style.display = 'none';
    }



    // Clear controls hiding timeout and class
    if (controlsTimeout) {
      clearTimeout(controlsTimeout);
      controlsTimeout = null;
    }
    DOM.cinemaMode.classList.remove('controls-hidden');

    // Update active session to remove currentlyWatching
    registrarSessaoAtiva();

    // Refresh indicators
    if (STATE.currentPage === 'home') renderHome();
    else if (STATE.currentPage === 'movies') renderMoviesPage();
    else if (STATE.currentPage === 'series') renderSeriesPage();
  }

  // ============================================================
  // DarkFlix - Watch Party Synchronization & Real-time Chat
  // ============================================================

  function initWatchPartyEvents() {
    // Toggle collapsible participants list
    const toggleParticipantsBtn = document.getElementById('toggle-participants-btn');
    const participantsList = document.getElementById('party-participants-list');
    const participantsChevron = document.getElementById('participants-toggle-chevron');
    if (toggleParticipantsBtn && participantsList) {
      toggleParticipantsBtn.onclick = (e) => {
        e.preventDefault();
        const isCollapsed = participantsList.style.display === 'none';
        participantsList.style.display = isCollapsed ? 'flex' : 'none';
        if (participantsChevron) {
          participantsChevron.textContent = isCollapsed ? '▼' : '►';
        }
      };
    }

    // 2b. Iniciar Watch Party a partir da Página de Canais
    const canalWatchPartyBtn = document.getElementById('canal-watch-party-btn');
    if (canalWatchPartyBtn) {
      canalWatchPartyBtn.onclick = (e) => {
        e.preventDefault();
        if (!STATE.activeCanalId) {
          showToast("Selecione um canal primeiro para criar uma sala.", "info");
          return;
        }
        createWatchPartyRoom(STATE.activeCanalId, 'canal');
      };
    }

    // 3. Copiar link de convite
    if (DOM.btnCopyRoomLink) {
      DOM.btnCopyRoomLink.onclick = (e) => {
        e.preventDefault();
        if (!STATE.roomCode) return;
        
        const inviteUrl = `${window.location.origin}${window.location.pathname}?room=${STATE.roomCode}`;
        navigator.clipboard.writeText(inviteUrl).then(() => {
          showToast("Link de convite copiado!", "success");
        }).catch((err) => {
          console.error("Erro ao copiar link:", err);
          showToast(`Código da sala: ${STATE.roomCode}`, "info");
        });
      };
    }

    // 4. Fechar chat sidebar (colapsar)
    if (DOM.btnCloseSidebarChat) {
      DOM.btnCloseSidebarChat.onclick = (e) => {
        e.preventDefault();
        if (DOM.watchPartySidebar) {
          DOM.watchPartySidebar.classList.add('collapsed');
          if (DOM.watchPartyFloatingControls) {
            DOM.watchPartyFloatingControls.style.display = 'block';
          }
        }
      };
    }

    // 5. Expandir chat sidebar (expandir)
    if (DOM.btnExpandSidebarChat) {
      DOM.btnExpandSidebarChat.onclick = (e) => {
        e.preventDefault();
        if (DOM.watchPartySidebar) {
          DOM.watchPartySidebar.classList.remove('collapsed');
          if (DOM.watchPartyFloatingControls) {
            DOM.watchPartyFloatingControls.style.display = 'none';
          }
          STATE.unreadChatCount = 0;
          if (DOM.partyUnreadBadge) {
            DOM.partyUnreadBadge.style.display = 'none';
            DOM.partyUnreadBadge.textContent = '0';
          }
          setTimeout(() => {
            if (DOM.partyChatLogs) DOM.partyChatLogs.scrollTop = DOM.partyChatLogs.scrollHeight;
          }, 100);
        }
      };
    }

    // Setup Emoji Picker
    const POPULAR_EMOJIS = ['😊', '😂', '😍', '👍', '🎉', '🔥', '😭', '😱', '🤔', '👏', '❤️', '🙌', '✨', '🤩', '😮', '🤦', '💀', '💩', '🍿', '🎬', '📺', '👀', '🤣', '💖', '⭐', '❌', '✔️', '😜', '😎', '🙏'];
    if (DOM.emojiPickerContainer) {
      DOM.emojiPickerContainer.innerHTML = POPULAR_EMOJIS.map(emoji => `
        <span class="emoji-picker-item" data-emoji="${emoji}">${emoji}</span>
      `).join('');

      DOM.emojiPickerContainer.querySelectorAll('.emoji-picker-item').forEach(item => {
        item.onclick = (e) => {
          e.stopPropagation();
          const emoji = item.dataset.emoji;
          const input = DOM.partyChatInput;
          if (input) {
            const startPos = input.selectionStart || 0;
            const endPos = input.selectionEnd || 0;
            const text = input.value;
            input.value = text.substring(0, startPos) + emoji + text.substring(endPos);
            input.focus();
            const newCursorPos = startPos + emoji.length;
            input.setSelectionRange(newCursorPos, newCursorPos);
            
            // Trigger input event to update typing indicator
            const event = new Event('input', { bubbles: true });
            input.dispatchEvent(event);
          }
          DOM.emojiPickerContainer.style.display = 'none';
        };
      });
    }

    if (DOM.btnEmojiPicker && DOM.emojiPickerContainer) {
      DOM.btnEmojiPicker.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const isVisible = DOM.emojiPickerContainer.style.display === 'grid';
        DOM.emojiPickerContainer.style.display = isVisible ? 'none' : 'grid';
      };
      
      // Close emoji picker when clicking outside
      document.addEventListener('click', (e) => {
        if (DOM.emojiPickerContainer && !DOM.btnEmojiPicker.contains(e.target) && !DOM.emojiPickerContainer.contains(e.target)) {
          DOM.emojiPickerContainer.style.display = 'none';
        }
      });
    }

    // Setup File Upload
    if (DOM.btnAttachFile && DOM.partyFileInput) {
      DOM.btnAttachFile.onclick = (e) => {
        e.preventDefault();
        DOM.partyFileInput.click();
      };
    }

    if (DOM.partyFileInput) {
      DOM.partyFileInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        STATE.attachedFileName = file.name;
        STATE.attachedFileType = file.type;

        showToast("Processando arquivo...", "info");

        const reader = new FileReader();
        reader.onload = (event) => {
          const base64Url = event.target.result;
          
          if (file.type.startsWith('image/')) {
            // Compress image using Canvas
            const img = new Image();
            img.src = base64Url;
            img.onload = () => {
              const canvas = document.createElement('canvas');
              let width = img.width;
              let height = img.height;
              const maxDim = 800; // Max width/height limit

              if (width > maxDim || height > maxDim) {
                if (width > height) {
                  height = Math.round((height * maxDim) / width);
                  width = maxDim;
                } else {
                  width = Math.round((width * maxDim) / height);
                  height = maxDim;
                }
              }

              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              ctx.drawImage(img, 0, 0, width, height);
              
              // Compress to JPEG with 0.7 quality
              const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7);
              
              STATE.attachedFileBase64 = compressedBase64;
              displayFilePreview(compressedBase64, file.name);
            };
          } else {
            // Check file size for non-image files
            if (file.size > 500 * 1024) {
              showToast("Arquivo muito grande! Máximo de 500KB.", "error");
              clearFileAttachment();
              return;
            }
            STATE.attachedFileBase64 = base64Url;
            // Use generic document icon or simple visual indicator
            displayFilePreview('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="%23a0a0b0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>', file.name);
          }
        };
        reader.readAsDataURL(file);
      };
    }

    function displayFilePreview(src, filename) {
      if (DOM.partyFilePreview && DOM.partyFilePreviewImg && DOM.partyFilePreviewName) {
        DOM.partyFilePreviewImg.src = src;
        DOM.partyFilePreviewName.textContent = filename;
        DOM.partyFilePreview.style.display = 'flex';
        
        // Remove 'required' from text input when file is selected
        if (DOM.partyChatInput) {
          DOM.partyChatInput.removeAttribute('required');
        }
      }
    }

    if (DOM.btnRemoveFilePreview) {
      DOM.btnRemoveFilePreview.onclick = (e) => {
        e.preventDefault();
        clearFileAttachment();
      };
    }

    function clearFileAttachment() {
      STATE.attachedFileBase64 = null;
      STATE.attachedFileName = null;
      STATE.attachedFileType = null;
      if (DOM.partyFileInput) DOM.partyFileInput.value = '';
      if (DOM.partyFilePreview) DOM.partyFilePreview.style.display = 'none';
      if (DOM.partyFilePreviewImg) DOM.partyFilePreviewImg.src = '';
      if (DOM.partyFilePreviewName) DOM.partyFilePreviewName.textContent = '';
      
      // Restore 'required' for text input
      if (DOM.partyChatInput) {
        DOM.partyChatInput.setAttribute('required', 'required');
      }
    }

    // 6. Enviar mensagem de chat
    let typingTimeout = null;
    if (DOM.partyChatForm) {
      DOM.partyChatForm.onsubmit = (e) => {
        e.preventDefault();
        if (!STATE.roomActive || !STATE.roomCode || !STATE.currentProfile) return;
        
        const text = DOM.partyChatInput.value.trim();
        // If no text AND no attached file, do nothing
        if (!text && !STATE.attachedFileBase64) return;
        
        DOM.partyChatInput.value = '';
        
        if (typingTimeout) clearTimeout(typingTimeout);
        const typingRef = ref(db, `watch_parties/${STATE.roomCode}/typing/${STATE.currentProfile.id}`);
        remove(typingRef).catch(e => {});
        
        const messageId = `msg_${Math.random().toString(36).substring(2, 10)}_${Date.now()}`;
        const msgData = {
          senderId: STATE.currentProfile.id,
          senderName: STATE.currentProfile.name,
          senderAvatar: STATE.currentProfile.avatar || '',
          text: text || '',
          timestamp: Date.now()
        };

        if (STATE.attachedFileBase64) {
          msgData.fileData = STATE.attachedFileBase64;
          msgData.fileName = STATE.attachedFileName;
          msgData.fileType = STATE.attachedFileType;
        }
        
        // Clear preview right away
        clearFileAttachment();
        
        set(ref(db, `watch_parties/${STATE.roomCode}/chat/${messageId}`), msgData)
          .catch(err => {
            console.error("Erro ao enviar mensagem:", err);
            showToast("Erro ao enviar mensagem.", "error");
          });
      };
    }

    // 6b. Monitorar digitação do usuário no input do chat
    const chatInput = document.getElementById('party-chat-input');
    if (chatInput) {
      chatInput.addEventListener('input', () => {
        if (!STATE.roomActive || !STATE.roomCode || !STATE.currentProfile) return;

        const typingRef = ref(db, `watch_parties/${STATE.roomCode}/typing/${STATE.currentProfile.id}`);
        set(typingRef, STATE.currentProfile.name).catch(e => console.warn("Erro ao definir digitando:", e));

        if (typingTimeout) clearTimeout(typingTimeout);
        typingTimeout = setTimeout(() => {
          remove(typingRef).catch(e => console.warn("Erro ao remover digitando:", e));
        }, 3000);
      });
      
      chatInput.addEventListener('blur', () => {
        if (STATE.roomActive && STATE.roomCode && STATE.currentProfile) {
          const typingRef = ref(db, `watch_parties/${STATE.roomCode}/typing/${STATE.currentProfile.id}`);
          remove(typingRef).catch(e => console.warn("Erro ao remover digitando:", e));
        }
      });
    }

    // 7. Sair da sala
    if (DOM.btnExitPartyRoom) {
      DOM.btnExitPartyRoom.onclick = (e) => {
        e.preventDefault();
        exitWatchPartyRoom();
      };
    }

    // 8. Dono pausar/retomar sincronização da sala
    const hostTogglePlayBtn = document.getElementById('btn-host-toggle-play');
    if (hostTogglePlayBtn) {
      hostTogglePlayBtn.onclick = async (e) => {
        e.preventDefault();
        if (!STATE.roomActive || !STATE.isHost || !STATE.roomCode) return;
        
        try {
          const roomRef = ref(db, `watch_parties/${STATE.roomCode}/state`);
          const snap = await get(roomRef);
          const currentState = snap.val() || { isPlaying: true, currentTime: 0 };
          const nextPlaying = !currentState.isPlaying;
          
          let elapsedSeconds = 0;
          if (STATE.watchStart && STATE.currentWatchItem) {
            elapsedSeconds = Math.round((Date.now() - STATE.watchStart) / 1000);
          }
          const totalElapsed = (STATE.currentWatchItem ? STATE.currentWatchItem.initialElapsedTime : 0) + elapsedSeconds;

          await update(roomRef, {
            isPlaying: nextPlaying,
            currentTime: totalElapsed,
            lastUpdated: Date.now()
          });
          
          hostTogglePlayBtn.textContent = nextPlaying ? "⏸️ Pausar Sala" : "▶️ Retomar Sala";
          showToast(nextPlaying ? "Sala retomada!" : "Sala pausada para todos!", "info");
        } catch (err) {
          console.error("Erro ao alternar reprodução da sala:", err);
        }
      };
    }

    // 9. Mutar/desmutar próprio microfone (Com conexões WebRTC completas)
    if (DOM.btnTogglePartyMic) {
      DOM.btnTogglePartyMic.onclick = (e) => {
        e.preventDefault();
        STATE.isMicActive = !STATE.isMicActive;
        
        const label = DOM.btnTogglePartyMic.querySelector('.mic-label');
        if (STATE.isMicActive) {
          if (!STATE.localVoiceStream) {
            navigator.mediaDevices.getUserMedia({
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true
              }
            })
              .then(stream => {
                DOM.btnTogglePartyMic.classList.remove('mic-muted');
                DOM.btnTogglePartyMic.classList.add('mic-active');
                if (label) label.textContent = "Falar";
                showToast("Microfone ativado!", "success");
                
                // Aplica o Noise Gate para evitar vazamento do canal
                const gatedStream = applyNoiseGate(stream, (speaking) => {
                  if (STATE.roomCode && STATE.currentProfile) {
                    update(ref(db, `watch_parties/${STATE.roomCode}/participants/${STATE.currentProfile.id}`), {
                      isSpeaking: speaking
                    });
                  }
                });

                gatedStream.rawStream = stream;
                STATE.localVoiceStream = gatedStream;

                reconnectAllVoicePeers();

                if (STATE.roomCode && STATE.currentProfile) {
                  update(ref(db, `watch_parties/${STATE.roomCode}/participants/${STATE.currentProfile.id}`), {
                    micActive: true
                  });
                }
              })
              .catch(err => {
                console.warn("Microfone negado:", err);
                showToast("Permissão de áudio necessária.", "error");
                STATE.isMicActive = false;
              });
          } else {
            DOM.btnTogglePartyMic.classList.remove('mic-muted');
            DOM.btnTogglePartyMic.classList.add('mic-active');
            if (label) label.textContent = "Falar";
            showToast("Microfone ativado!", "success");

            STATE.localVoiceStream.getTracks().forEach(track => {
              track.enabled = true;
            });
            if (STATE.localVoiceStream.rawStream) {
              STATE.localVoiceStream.rawStream.getTracks().forEach(track => {
                track.enabled = true;
              });
            }

            if (STATE.roomCode && STATE.currentProfile) {
              update(ref(db, `watch_parties/${STATE.roomCode}/participants/${STATE.currentProfile.id}`), {
                micActive: true
              });
            }
          }
        } else {
          DOM.btnTogglePartyMic.classList.add('mic-muted');
          DOM.btnTogglePartyMic.classList.remove('mic-active');
          if (label) label.textContent = "Mutado";
          showToast("Microfone mutado.", "info");
          
          if (STATE.localVoiceStream) {
            STATE.localVoiceStream.getTracks().forEach(track => {
              track.enabled = false;
            });
            if (STATE.localVoiceStream.rawStream) {
              STATE.localVoiceStream.rawStream.getTracks().forEach(track => {
                track.enabled = false;
              });
            }
          }
          
          if (STATE.roomCode && STATE.currentProfile) {
            update(ref(db, `watch_parties/${STATE.roomCode}/participants/${STATE.currentProfile.id}`), {
              isSpeaking: false,
              micActive: false
            });
          }
        }
      };
    }
  }

  // ---------- Sound Effects (Web Audio API) ----------
  function playRoomSound(type) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      
      if (!STATE.audioCtx) {
        STATE.audioCtx = new AudioContext();
      }
      const ctx = STATE.audioCtx;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      
      const playChime = (frequency, duration, volume, waveType = 'sine') => {
        try {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          
          osc.type = waveType;
          osc.frequency.value = frequency;
          
          gain.gain.setValueAtTime(volume, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.00001, ctx.currentTime + duration);
          
          osc.connect(gain);
          gain.connect(ctx.destination);
          
          osc.start();
          osc.stop(ctx.currentTime + duration);
        } catch (e) {
          console.warn("Erro ao tocar chime:", e);
        }
      };

      if (type === 'request') {
        // Doorbell chime: E5 (659.25 Hz) then A5 (880 Hz)
        playChime(659.25, 0.2, 0.08);
        setTimeout(() => {
          playChime(880.00, 0.35, 0.08);
        }, 150);
      } else if (type === 'leave') {
        // Downward tone: G4 (392 Hz) then E4 (329.63 Hz)
        playChime(392.00, 0.18, 0.06);
        setTimeout(() => {
          playChime(329.63, 0.3, 0.06);
        }, 120);
      } else if (type === 'message') {
        // Extremely soft pop: 900 Hz, 0.08s duration, 0.012 volume
        playChime(900.00, 0.08, 0.012, 'sine');
      }
    } catch (err) {
      console.warn("Erro no Web Audio API:", err);
    }
  }

  async function createWatchPartyRoom(movieId, type, season = null, episode = null) {
    if (type !== 'canal') {
      showToast("Assistir com amigos é exclusivo para canais ao vivo.", "error");
      return;
    }
    if (!STATE.currentUser || !STATE.currentProfile) {
      showToast("Selecione seu perfil antes de criar uma sala.", "error");
      return;
    }

    const randomId = 'room_' + Math.random().toString(36).substring(2, 8).toUpperCase();
    showToast("Criando sala de cinema...", "info");
    
    let movieTitle = "Canal";
    let backdrop = "";
    const canal = listaCanais.find(c => c.id === movieId);
    if (canal) {
      movieTitle = canal.nome;
      backdrop = canal.logo || '';
    }

    const roomData = {
      id: randomId,
      hostUid: STATE.currentUser.uid,
      hostProfileId: STATE.currentProfile.id,
      hostName: STATE.currentProfile.name,
      movieId: movieId,
      mediaType: 'canal',
      title: movieTitle,
      backdrop: backdrop || '',
      state: {
        isPlaying: true,
        currentTime: 0,
        lastUpdated: Date.now()
      },
      createdAt: Date.now()
    };

    try {
      const roomRef = ref(db, `watch_parties/${randomId}`);
      await set(roomRef, roomData);
      
      STATE.isHost = true;
      STATE.roomCode = randomId;
      STATE.roomActive = true;
      
      joinWatchPartyRoom(randomId, roomData);
    } catch (err) {
      console.error("Erro ao criar sala:", err);

      if (err.code === 'PERMISSION_DENIED' || (err.message && err.message.includes('PERMISSION_DENIED'))) {
        showToast("⚠️ Sem permissão no Firebase! Veja o alerta com instruções.", "error");
        alert(
          "🔒 PERMISSÃO NEGADA - Firebase Realtime Database\n\n" +
          "O Firebase bloqueou a criação da sala porque o caminho 'watch_parties' não está autorizado.\n\n" +
          "COMO RESOLVER:\n" +
          "1. Acesse o Firebase Console do seu projeto\n" +
          "2. Vá em Build > Realtime Database > Regras (Rules)\n" +
          "3. Adicione esta regra:\n\n" +
          '  "watch_parties": {\n' +
          '    ".read": "auth != null",\n' +
          '    ".write": "auth != null"\n' +
          '  }\n\n' +
          "4. Clique em Publicar (Publish)\n" +
          "5. Tente criar a sala novamente!"
        );
      } else {
        showToast(`Erro ao criar sala: ${err.message || err.code || err}`, "error");
      }
    }
  }

  async function joinWatchPartyRoom(roomCode, preloadedRoomData = null) {
    if (!STATE.currentUser || !STATE.currentProfile) {
      localStorage.setItem('darkflix_pending_room_code', roomCode);
      showToast("Selecione seu perfil para entrar na sala.", "info");
      navigateTo('profiles');
      return;
    }

    let roomData = preloadedRoomData;
    if (!roomData) {
      try {
        showToast("Conectando à sala...", "info");
        const snap = await get(ref(db, `watch_parties/${roomCode}`));
        if (!snap.exists()) {
          showToast("Esta sala não existe ou expirou.", "error");
          localStorage.removeItem('darkflix_pending_room_code');
          window.history.replaceState({}, document.title, window.location.pathname);
          return;
        }
        roomData = snap.val();
      } catch (err) {
        console.error("Erro ao buscar sala:", err);
        showToast("Erro ao conectar com a sala.", "error");
        return;
      }
    }

    if (roomData.mediaType !== 'canal') {
      showToast("Esta sala é inválida. Assistir com amigos é exclusivo para canais ao vivo.", "error");
      window.history.replaceState({}, document.title, window.location.pathname);
      return;
    }

    const isHost = roomData.hostProfileId === STATE.currentProfile.id && roomData.hostUid === STATE.currentUser.uid;
    if (isHost) {
      actualJoinWatchPartyRoom(roomCode, roomData);
    } else {
      showLobbyScreen(roomCode, roomData);
    }
  }

  async function actualJoinWatchPartyRoom(roomCode, roomData) {
    STATE.roomCode = roomCode;
    STATE.roomActive = true;
    STATE.isHost = roomData.hostProfileId === STATE.currentProfile.id && roomData.hostUid === STATE.currentUser.uid;
    STATE.participantRegistered = false; // Reset before registration
    STATE.previousParticipantIds = null; // Reset previous participants list

    if (STATE.isHost) {
      setupHostLobbyListener(roomCode);
    }
    registrarWatchPartyConquista(roomCode);
    
    // Atualizar a URL com o código da sala para permitir recarregar a página sem perder a sala
    const newUrl = `${window.location.origin}${window.location.pathname}?room=${roomCode}`;
    if (window.location.href !== newUrl) {
      window.history.replaceState({}, document.title, newUrl);
    }
    
    // Safely update DOM code displays
    const roomCodeDisplay = document.getElementById('room-code-display');
    if (roomCodeDisplay) roomCodeDisplay.textContent = `#${roomCode}`;

    const watchPartySidebar = document.getElementById('watch-party-sidebar');
    if (watchPartySidebar) {
      watchPartySidebar.style.display = 'flex';
      watchPartySidebar.classList.remove('collapsed');
    }

    const watchPartyFloatingControls = document.getElementById('watch-party-floating-controls');
    if (watchPartyFloatingControls) watchPartyFloatingControls.style.display = 'none';
    
    const hostTogglePlayBtn = document.getElementById('btn-host-toggle-play');
    if (hostTogglePlayBtn) {
      hostTogglePlayBtn.style.display = STATE.isHost ? 'inline-flex' : 'none';
      hostTogglePlayBtn.textContent = roomData.state.isPlaying ? "⏸️ Pausar Sala" : "▶️ Retomar Sala";
    }

    // Populate channels dropdown & bind host selection
    const hostSelectorContainer = document.getElementById('sidebar-host-channel-selector');
    const channelSelect = document.getElementById('room-channel-select');
    if (hostSelectorContainer) {
      hostSelectorContainer.style.display = STATE.isHost ? 'block' : 'none';
    }

    if (channelSelect) {
      const sortedCanais = [...listaCanais].sort((a, b) => a.nome.localeCompare(b.nome));
      const abertos = sortedCanais.filter(c => c.categoria === 'aberto');
      const fechados = sortedCanais.filter(c => c.categoria === 'fechado');
      const twitch = sortedCanais.filter(c => c.categoria === 'twitch');
      
      let selectHtml = '<option value="">-- Trocar de Canal --</option>';
      
      if (abertos.length > 0) {
        selectHtml += `<optgroup label="📺 Canais Abertos">`;
        abertos.forEach(c => {
          const isMaint = STATE.maintenanceChannels && STATE.maintenanceChannels[c.id] === true;
          const isHidden = STATE.hiddenChannels && STATE.hiddenChannels[c.id] === true;
          if (!isHidden) {
            selectHtml += `<option value="${c.id}"${isMaint ? ' disabled' : ''}>${c.nome}${isMaint ? ' (Manutenção)' : ''}</option>`;
          }
        });
        selectHtml += `</optgroup>`;
      }
      
      if (fechados.length > 0) {
        selectHtml += `<optgroup label="🔒 Canais Fechados">`;
        fechados.forEach(c => {
          const isMaint = STATE.maintenanceChannels && STATE.maintenanceChannels[c.id] === true;
          const isHidden = STATE.hiddenChannels && STATE.hiddenChannels[c.id] === true;
          if (!isHidden) {
            selectHtml += `<option value="${c.id}"${isMaint ? ' disabled' : ''}>${c.nome}${isMaint ? ' (Manutenção)' : ''}</option>`;
          }
        });
        selectHtml += `</optgroup>`;
      }

      if (twitch.length > 0) {
        selectHtml += `<optgroup label="🟣 Streamers Twitch">`;
        twitch.forEach(c => {
          const isMaint = STATE.maintenanceChannels && STATE.maintenanceChannels[c.id] === true;
          const isHidden = STATE.hiddenChannels && STATE.hiddenChannels[c.id] === true;
          if (!isHidden) {
            selectHtml += `<option value="${c.id}"${isMaint ? ' disabled' : ''}>${c.nome}${isMaint ? ' (Manutenção)' : ''}</option>`;
          }
        });
        selectHtml += `</optgroup>`;
      }
      
      channelSelect.innerHTML = selectHtml;
      channelSelect.value = roomData.movieId;

      channelSelect.onchange = async (e) => {
        const newChannelId = e.target.value;
        if (!newChannelId) return;

        const newChannel = listaCanais.find(c => c.id === newChannelId);
        if (!newChannel) return;

        if (STATE.roomActive && STATE.isHost && STATE.roomCode) {
          showToast(`Trocando canal para ${newChannel.nome}...`, 'info');
          try {
            await update(ref(db, `watch_parties/${STATE.roomCode}`), {
              movieId: newChannelId,
              title: newChannel.nome,
              mediaType: 'canal',
              state: {
                isPlaying: true,
                currentTime: 0,
                lastUpdated: Date.now()
              }
            });
            openCinema(newChannelId, newChannel.nome, 'canal');
          } catch (err) {
            console.error("Erro ao trocar canal da sala no Firebase:", err);
            showToast("Erro ao trocar canal.", "error");
          }
        }
      };
    }

    // Register room state listener BEFORE anything else
    const roomRef = ref(db, `watch_parties/${roomCode}`);
    STATE.roomListener = onValue(roomRef, (snap) => {
      try {
        const data = snap.val();
        if (!data) {
          if (!STATE.isHost) {
            showToast("Sala encerrada pelo anfitrião.", "info");
            exitWatchPartyRoom(true);
          }
          return;
        }

        // Detect host changes in real-time
        if (data.hostProfileId && STATE.currentProfile) {
          const wasHost = STATE.isHost;
          const isNowHost = data.hostProfileId === STATE.currentProfile.id && data.hostUid === STATE.currentUser.uid;
          
          if (isNowHost !== wasHost) {
            STATE.isHost = isNowHost;
            
            // Update host controls visibility
            const hostTogglePlayBtn = document.getElementById('btn-host-toggle-play');
            if (hostTogglePlayBtn) {
              hostTogglePlayBtn.style.display = isNowHost ? 'inline-flex' : 'none';
            }
            const hostSelectorContainer = document.getElementById('sidebar-host-channel-selector');
            if (hostSelectorContainer) {
              hostSelectorContainer.style.display = isNowHost ? 'block' : 'none';
            }
            
            if (isNowHost && !wasHost) {
              showToast("👑 Você agora é o anfitrião da sala!", "success");
              setupHostLobbyListener(roomCode);
            } else if (!isNowHost && wasHost) {
              if (STATE.lobbyListener) {
                STATE.lobbyListener();
                STATE.lobbyListener = null;
              }
              const notifContainer = document.getElementById('lobby-notif-container');
              if (notifContainer) notifContainer.remove();
            }
          }
        }

        // If sintonized channel select is present, keep it in sync
        const channelSelect = document.getElementById('room-channel-select');
        if (channelSelect && channelSelect.value !== data.movieId) {
          channelSelect.value = data.movieId;
        }

        // Sync channel transitions
        const currentWatch = STATE.currentWatchItem || {};
        const currentWatchId = String(currentWatch.id || '');
        const roomMovieId = String(data.movieId || '');
        if (!STATE.isHost && (currentWatchId !== roomMovieId)) {
          showToast(`🎥 O anfitrião mudou o canal para: ${data.title}`, "info");
          openCinema(data.movieId, data.title, data.mediaType);
          return;
        }

        const roomState = data.state || {};
        const isPlaying = roomState.isPlaying !== false;

        if (!STATE.isHost) {
          const clapprCont = document.getElementById('cinema-clappr-player');
          const cinemaPauseScreen = document.getElementById('cinema-pause-screen');
          
          if (!isPlaying) {
            if (cinemaPauseScreen) cinemaPauseScreen.style.display = 'flex';
            if (clapprCont && window.cinemaClapprPlayer) {
              try { window.cinemaClapprPlayer.pause(); } catch(e){}
            }
          } else {
            if (cinemaPauseScreen) cinemaPauseScreen.style.display = 'none';
            if (clapprCont) clapprCont.style.display = 'block';
            if (window.cinemaClapprPlayer) {
              try { window.cinemaClapprPlayer.play(); } catch(e){}
            }
          }
        }
      } catch (err) {
        console.error("Erro no roomListener:", err);
      }
    });

    // Register participants listener
    const participantsRef = ref(db, `watch_parties/${roomCode}/participants`);
    STATE.participantsListener = onValue(participantsRef, (snap) => {
      try {
        const listContainer = document.getElementById('party-participants-list');
        if (!listContainer) return;

        if (!snap.exists()) {
          listContainer.innerHTML = '<div style="font-size:0.75rem; color:var(--text-muted);">Ninguém na sala.</div>';
          if (STATE.roomActive && STATE.previousParticipantIds && STATE.previousParticipantIds.length > 0) {
            playRoomSound('leave');
          }
          STATE.previousParticipantIds = [];
          return;
        }

        const participants = snap.val();

        // Verificar se fomos expulsos (nossos dados não estão mais presentes e já estávamos registrados)
        const currentProfileId = STATE.currentProfile ? STATE.currentProfile.id : null;
        if (STATE.participantRegistered && currentProfileId && !participants[currentProfileId] && !STATE.isHost) {
          showToast("❌ Você foi removido da sala pelo anfitrião.", "error");
          exitWatchPartyRoom();
          return;
        }

        const currentPids = Object.keys(participants);
        if (STATE.roomActive && STATE.previousParticipantIds) {
          // Check if someone left
          const leftPids = STATE.previousParticipantIds.filter(pid => !currentPids.includes(pid));
          if (leftPids.length > 0) {
            playRoomSound('leave');
          }
        }
        STATE.previousParticipantIds = currentPids;

        let html = '';

        // --- WebRTC voice connections sync ---
        if (STATE.roomActive && currentProfileId) {
          syncVoiceConnections(participants, currentProfileId);
        }

        Object.keys(participants).forEach(pid => {
          const p = participants[pid];
          if (!p) return;

          const isSelf = currentProfileId && p.id === currentProfileId;
          const isMuted = STATE.mutedParticipants.includes(p.id);
          const micIcon = isMuted ? '🔇' : '🔊';
          const isSpeaking = p.isSpeaking === true && !isMuted;
          const speakingClass = isSpeaking ? ' speaking' : '';
          const equalizerHTML = isSpeaking ? `
            <div class="speaking-indicator">
              <div class="bar"></div>
              <div class="bar"></div>
              <div class="bar"></div>
            </div>
          ` : '';

          const isCurrentHost = STATE.isHost;
          const transferBtn = (isCurrentHost && !isSelf) ? `
                <button class="btn-transfer-host" data-pid="${p.id}" data-uid="${p.uid || ''}" data-name="${p.name}" title="Transferir anfitrião para ${p.name}" style="background:none; border:none; cursor:pointer; font-size:1rem; padding:2px 4px; margin-right:2px; opacity:0.7; transition:opacity 0.2s;" onmouseover="this.style.opacity=1" onmouseout="this.style.opacity=0.7">
                  👑
                </button>
              ` : '';
          const kickBtn = (isCurrentHost && !isSelf) ? `
                <button class="btn-kick-participant" data-pid="${p.id}" data-name="${p.name}" title="Remover ${p.name} da sala" style="background:none; border:none; cursor:pointer; font-size:1.1rem; padding:2px 4px; opacity:0.7; transition:opacity 0.2s; color:#e50914;" onmouseover="this.style.opacity=1" onmouseout="this.style.opacity=0.7">
                  ❌
                </button>
              ` : '';

          html += `
            <div class="participant-item${p.isHost ? ' host' : ''}" data-id="${p.id}">
              <div class="participant-avatar-wrapper${speakingClass}">
                <img src="${p.avatar || PRESET_AVATARS[0].url}" alt="${p.name}">
                <span class="participant-status-dot"></span>
              </div>
              <span class="participant-name" title="${p.name}">
                ${p.name}${isSelf ? ' (Você)' : ''}${p.isHost ? ' 👑' : ''}${equalizerHTML}
              </span>
              <div style="display:flex; align-items:center; gap:2px;">
                ${transferBtn}
                ${kickBtn}
                ${!isSelf ? `
                  <button class="btn-participant-mute${isMuted ? ' muted' : ''}" data-id="${p.id}" title="${isMuted ? 'Desmutar amigo' : 'Mutar amigo'}">
                    ${micIcon}
                  </button>
                ` : ''}
              </div>
            </div>
          `;
        });

        listContainer.innerHTML = html;

        listContainer.querySelectorAll('.btn-participant-mute').forEach(btn => {
          btn.onclick = () => {
            const targetPid = btn.dataset.id;
            const index = STATE.mutedParticipants.indexOf(targetPid);
            if (index > -1) {
              STATE.mutedParticipants.splice(index, 1);
              showToast("Usuário desmutado localmente.", "success");
            } else {
              STATE.mutedParticipants.push(targetPid);
              showToast("Usuário mutado para você.", "info");
            }
            if (STATE.participantsListener) {
              get(participantsRef);
            }
          };
        });

        // Host transfer button handlers
        listContainer.querySelectorAll('.btn-transfer-host').forEach(btn => {
          btn.onclick = () => {
            const targetPid = btn.dataset.pid;
            const targetUid = btn.dataset.uid;
            const targetName = btn.dataset.name;
            if (confirm(`Transferir o título de anfitrião para ${targetName}?`)) {
              transferirAnfitriao(targetPid, targetUid, targetName);
            }
          };
        });

        // Host kick button handlers
        listContainer.querySelectorAll('.btn-kick-participant').forEach(btn => {
          btn.onclick = async () => {
            const targetPid = btn.dataset.pid;
            const targetName = btn.dataset.name;
            const confirmado = await confirmarCustomizado(
              `Tem certeza que deseja remover ${targetName} da sala?`,
              "Remover Participante"
            );
            if (confirmado) {
              removerParticipante(targetPid, targetName);
            }
          };
        });
      } catch (err) {
        console.error("Erro no participantsListener:", err);
      }
    });

    // Register chat listener
    const chatRef = ref(db, `watch_parties/${roomCode}/chat`);
    STATE.chatListener = onValue(chatRef, (snap) => {
      try {
        const chatLogs = document.getElementById('party-chat-logs');
        if (!chatLogs) return;

        if (!snap.exists()) {
          chatLogs.innerHTML = '<div class="chat-message-system">🎈 Chat ativo! Envie uma mensagem.</div>';
          return;
        }

        const messages = snap.val();
        const sortedMessages = Object.values(messages).sort((a, b) => a.timestamp - b.timestamp);
        const wasAtBottom = chatLogs.scrollHeight - chatLogs.clientHeight <= chatLogs.scrollTop + 50;
        
        const chatUnreadBadge = document.getElementById('party-unread-badge');
        const partySidebar = document.getElementById('watch-party-sidebar');
        const lastMessageCount = chatLogs.querySelectorAll('.chat-message-item, .chat-message-system').length;

        const currentProfileId = STATE.currentProfile ? STATE.currentProfile.id : null;

        // Play chat sound when a new message arrives from another user
        if (lastMessageCount > 0 && sortedMessages.length > lastMessageCount) {
          const newMessages = sortedMessages.slice(lastMessageCount);
          const hasNewUserMessage = newMessages.some(msg => msg && msg.senderId !== 'system' && msg.senderId !== currentProfileId);
          if (hasNewUserMessage) {
            playRoomSound('message');
          }
        }

        chatLogs.innerHTML = sortedMessages.map(msg => {
          if (!msg) return '';
          if (msg.senderId === 'system') {
            return `<div class="chat-message-system">${msg.text}</div>`;
          }
          
          const isSelf = currentProfileId && msg.senderId === currentProfileId;
          const senderAvatar = msg.senderAvatar || PRESET_AVATARS[0].url;

          const msgDate = new Date(msg.timestamp);
          const msgTime = !isNaN(msgDate.getTime()) ? `${String(msgDate.getHours()).padStart(2, '0')}:${String(msgDate.getMinutes()).padStart(2, '0')}` : '';

          let bubbleContent = '';
          if (msg.text) {
            bubbleContent += `<div class="message-text">${msg.text}</div>`;
          }
          if (msg.fileData) {
            if (msg.fileType && msg.fileType.startsWith('image/')) {
              bubbleContent += `<img src="${msg.fileData}" class="chat-message-image" alt="Imagem compartilhada">`;
            } else {
              bubbleContent += `
                <a href="${msg.fileData}" download="${msg.fileName || 'arquivo'}" style="display:flex; align-items:center; gap:6px; color:var(--accent); text-decoration:underline; font-size:0.8rem; margin-top:4px;">
                  📁 ${msg.fileName || 'Baixar Arquivo'}
                </a>
              `;
            }
          }

          return `
            <div class="chat-message-item${isSelf ? ' self' : ''}">
              <div class="message-sender-meta">
                ${!isSelf ? `<img src="${senderAvatar}" class="message-sender-avatar">` : ''}
                <span class="message-sender-name">${msg.senderName}</span>
                <span class="message-time" style="opacity:0.6; margin-left: 4px;">${msgTime}</span>
              </div>
              <div class="message-bubble">${bubbleContent}</div>
            </div>
          `;
        }).join('');

        // Bind click-to-expand image lightbox
        chatLogs.querySelectorAll('.chat-message-image').forEach(img => {
          img.onclick = () => {
            if (DOM.chatImageModal && DOM.chatImageLightboxImg) {
              DOM.chatImageLightboxImg.src = img.src;
              DOM.chatImageModal.classList.add('active');
              document.body.style.overflow = 'hidden';
            }
          };
        });

        if (wasAtBottom || sortedMessages.length > lastMessageCount) {
          chatLogs.scrollTop = chatLogs.scrollHeight;
        }

        if (partySidebar && partySidebar.classList.contains('collapsed') && sortedMessages.length > lastMessageCount) {
          STATE.unreadChatCount += (sortedMessages.length - lastMessageCount);
          if (chatUnreadBadge) {
            chatUnreadBadge.style.display = 'inline-block';
            chatUnreadBadge.textContent = STATE.unreadChatCount;
          }
          const lastMsg = sortedMessages[sortedMessages.length - 1];
          if (lastMsg && lastMsg.senderId !== 'system' && lastMsg.senderId !== currentProfileId) {
            showToast(`💬 ${lastMsg.senderName}: "${lastMsg.text}"`, 'info');
          }
        }
      } catch (err) {
        console.error("Erro no chatListener:", err);
      }
    });

    // Register typing listener
    const typingRef = ref(db, `watch_parties/${roomCode}/typing`);
    const typingIndicator = document.getElementById('party-typing-indicator');
    STATE.typingListener = onValue(typingRef, (snap) => {
      try {
        if (!typingIndicator) return;
        if (!snap.exists()) {
          typingIndicator.style.display = 'none';
          typingIndicator.innerHTML = '';
          return;
        }

        const typers = snap.val() || {};
        const currentProfileId = STATE.currentProfile ? STATE.currentProfile.id : null;
        
        const names = [];
        Object.keys(typers).forEach(id => {
          if (id !== currentProfileId && typers[id]) {
            names.push(typers[id]);
          }
        });

        if (names.length === 0) {
          typingIndicator.style.display = 'none';
          typingIndicator.innerHTML = '';
          return;
        }

        let typingText = '';
        if (names.length === 1) {
          typingText = `<strong>${names[0]}</strong> está digitando`;
        } else if (names.length === 2) {
          typingText = `<strong>${names[0]}</strong> e <strong>${names[1]}</strong> estão digitando`;
        } else {
          typingText = `Várias pessoas estão digitando`;
        }

        typingIndicator.innerHTML = `
          <span>${typingText}</span>
          <div class="typing-dots">
            <span></span>
            <span></span>
            <span></span>
          </div>
        `;
        typingIndicator.style.display = 'flex';
      } catch (err) {
        console.error("Erro no typingListener:", err);
      }
    });

    // Register participant in Firebase
    const participantRef = ref(db, `watch_parties/${roomCode}/participants/${STATE.currentProfile.id}`);
    try {
      await set(participantRef, {
        id: STATE.currentProfile.id,
        uid: STATE.currentUser.uid,
        name: STATE.currentProfile.name,
        avatar: STATE.currentProfile.avatar || PRESET_AVATARS[0].url,
        isHost: STATE.isHost,
        isSpeaking: false,
        micActive: false, // New property
        joinedAt: Date.now()
      });
      STATE.participantRegistered = true;
      onDisconnect(participantRef).remove().catch(e => console.warn("Erro no onDisconnect:", e));
      onDisconnect(ref(db, `watch_parties/${roomCode}/lastActive`)).set(serverTimestamp()).catch(e => {});

      // Register onDisconnect system message for leaving room
      const systemLeaveMsgId = `sys_leave_${STATE.currentProfile.id}_${Date.now()}`;
      const systemLeaveMsgRef = ref(db, `watch_parties/${roomCode}/chat/${systemLeaveMsgId}`);
      STATE.systemLeaveMsgId = systemLeaveMsgId;
      onDisconnect(systemLeaveMsgRef).set({
        senderId: 'system',
        senderName: 'Sistema',
        senderAvatar: '',
        text: `🚪 ${STATE.currentProfile.name} saiu da sala.`,
        timestamp: Date.now()
      }).catch(e => console.warn("Erro no onDisconnect chat:", e));

      // Record room in history
      await recordRoomHistory(roomCode, roomData.title, roomData.hostName || 'Anfitrião', 'active');
    } catch (err) {
      console.error("Erro ao registrar participant:", err);
      showToast("Erro ao registrar participante na sala.", "error");
    }

    // Open cinema mode for channel sintonization
    try {
      openCinema(roomData.movieId, roomData.title, roomData.mediaType);
    } catch (err) {
      console.error("Erro ao abrir cinema:", err);
    }

    // Send entry message
    try {
      const systemMsgId = `sys_${Math.random().toString(36).substring(2, 10)}_${Date.now()}`;
      await set(ref(db, `watch_parties/${roomCode}/chat/${systemMsgId}`), {
        senderId: 'system',
        senderName: 'Sistema',
        senderAvatar: '',
        text: `👋 ${STATE.currentProfile.name} entrou na sala.`,
        timestamp: Date.now()
      });
    } catch (err) {
      console.warn("Erro ao enviar mensagem do sistema:", err);
    }
  }

  // ---------- Host Transfer ----------
  async function transferirAnfitriao(targetPid, targetUid, targetName) {
    if (!STATE.roomCode || !STATE.isHost) {
      showToast("Você não é o anfitrião desta sala.", "error");
      return;
    }

    const code = STATE.roomCode;
    const myProfileId = STATE.currentProfile ? STATE.currentProfile.id : null;

    try {
      const updates = {};
      updates[`watch_parties/${code}/hostProfileId`] = targetPid;
      updates[`watch_parties/${code}/hostUid`] = targetUid;
      updates[`watch_parties/${code}/hostName`] = targetName;
      if (myProfileId) {
        updates[`watch_parties/${code}/participants/${myProfileId}/isHost`] = false;
      }
      updates[`watch_parties/${code}/participants/${targetPid}/isHost`] = true;

      const sysMsgId = `sys_transfer_${Date.now()}`;
      updates[`watch_parties/${code}/chat/${sysMsgId}`] = {
        senderId: 'system',
        senderName: 'Sistema',
        senderAvatar: '',
        text: `👑 ${STATE.currentProfile.name} transferiu o título de anfitrião para ${targetName}.`,
        timestamp: Date.now()
      };

      await update(ref(db), updates);

      // Update local state
      STATE.isHost = false;

      // Hide host controls
      const hostTogglePlayBtn = document.getElementById('btn-host-toggle-play');
      if (hostTogglePlayBtn) hostTogglePlayBtn.style.display = 'none';
      const hostSelectorContainer = document.getElementById('sidebar-host-channel-selector');
      if (hostSelectorContainer) hostSelectorContainer.style.display = 'none';

      showToast(`👑 Você transferiu o título de anfitrião para ${targetName}.`, 'success');
    } catch (err) {
      console.error("Erro ao transferir anfitrião:", err);
      showToast("Erro ao transferir anfitrião.", "error");
    }
  }

  async function removerParticipante(targetPid, targetName) {
    if (!STATE.roomCode || !STATE.isHost) return;
    try {
      const code = STATE.roomCode;
      
      // Enviar mensagem de sistema no chat
      const systemMsgId = `sys_kick_${targetPid}_${Date.now()}`;
      await set(ref(db, `watch_parties/${code}/chat/${systemMsgId}`), {
        senderId: 'system',
        senderName: 'Sistema',
        senderAvatar: '',
        text: `❌ ${targetName} foi removido da sala pelo anfitrião.`,
        timestamp: Date.now()
      });
      
      // Remover participante do banco
      await remove(ref(db, `watch_parties/${code}/participants/${targetPid}`));
      await remove(ref(db, `watch_parties/${code}/typing/${targetPid}`));
      
      showToast(`Participante ${targetName} removido.`, "success");
    } catch (err) {
      console.error("Erro ao remover participante:", err);
      showToast("Erro ao remover participante.", "error");
    }
  }

  function showLobbyScreen(roomCode, roomData) {
    const oldLobby = document.getElementById('lobby-waiting-screen');
    if (oldLobby) oldLobby.remove();

    const lobby = document.createElement('div');
    lobby.id = 'lobby-waiting-screen';
    lobby.style.cssText = `
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: rgba(6, 6, 10, 0.95);
      backdrop-filter: blur(20px);
      display: flex;
      align-items: center;
      justify-content: center;
      font-family: 'Montserrat', sans-serif;
    `;

    lobby.innerHTML = `
      <div style="background: var(--bg-card); border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 40px; text-align: center; max-width: 420px; width: 90%; box-shadow: var(--shadow-lg); display: flex; flex-direction: column; align-items: center; gap: 20px;">
        <div style="position: relative;">
          <img src="${STATE.currentProfile.avatar || PRESET_AVATARS[0].url}" style="width: 80px; height: 80px; border-radius: 50%; border: 3px solid var(--accent); object-fit: cover;">
          <div style="position: absolute; bottom: 0; right: 0; background: var(--accent); width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 2px solid var(--bg-card); font-size: 0.75rem;">
            ⏳
          </div>
        </div>
        <div>
          <h3 style="font-size: 1.25rem; font-weight: 800; color: var(--text-primary); margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px;">Solicitação de Entrada</h3>
          <p style="font-size: 0.88rem; color: var(--text-secondary); line-height: 1.5;">Olá <strong>${STATE.currentProfile.name}</strong>! Aguarde enquanto o anfitrião da sala aprova a sua entrada...</p>
        </div>
        
        <div style="display: flex; gap: 8px; justify-content: center; margin: 10px 0;">
          <span style="display: inline-block; width: 8px; height: 8px; background: var(--accent); border-radius: 50%; animation: pulse 1.5s infinite; animation-delay: 0s;"></span>
          <span style="display: inline-block; width: 8px; height: 8px; background: var(--accent); border-radius: 50%; animation: pulse 1.5s infinite; animation-delay: 0.3s;"></span>
          <span style="display: inline-block; width: 8px; height: 8px; background: var(--accent); border-radius: 50%; animation: pulse 1.5s infinite; animation-delay: 0.6s;"></span>
        </div>

        <div style="font-size: 0.8rem; color: var(--text-muted); background: rgba(255,255,255,0.02); padding: 10px 15px; border-radius: var(--radius-sm); border: 1px solid var(--border); width: 100%;">
          Sala: <strong style="color: var(--text-primary);">${roomData.title}</strong><br>
          Anfitrião: <strong style="color: var(--text-primary);">${roomData.hostName || 'Anfitrião'}</strong>
        </div>
        
        <button id="btn-cancel-lobby-req" class="btn btn-secondary" style="width: 100%; padding: 12px 20px; font-size: 0.88rem;">
          Cancelar Solicitação
        </button>
      </div>
    `;

    document.body.appendChild(lobby);
    document.body.style.overflow = 'hidden';

    const lobbyRequestRef = ref(db, `watch_parties/${roomCode}/lobby/${STATE.currentProfile.id}`);
    
    // Escrever requisição
    set(lobbyRequestRef, {
      id: STATE.currentProfile.id,
      name: STATE.currentProfile.name,
      avatar: STATE.currentProfile.avatar || PRESET_AVATARS[0].url,
      uid: STATE.currentUser.uid,
      status: 'pending',
      timestamp: Date.now()
    }).catch(err => {
      console.error("Erro ao enviar solicitação para o lobby:", err);
      showToast("Erro ao conectar ao lobby da sala.", "error");
      lobby.remove();
      document.body.style.overflow = '';
    });

    onDisconnect(lobbyRequestRef).remove().catch(() => {});

    // Escutar status
    const statusUnsub = onValue(lobbyRequestRef, (snap) => {
      if (!snap.exists()) {
        // Se foi removido do lobby, assume como recusado (a não ser que já tenha aprovado e limpado)
        showToast("❌ Entrada recusada pelo anfitrião.", "error");
        statusUnsub();
        lobby.remove();
        document.body.style.overflow = '';
        window.history.replaceState({}, document.title, window.location.pathname);
        navigateTo('home');
        return;
      }

      const data = snap.val();
      if (data.status === 'approved') {
        showToast("✅ Entrada liberada pelo anfitrião!", "success");
        statusUnsub();
        onDisconnect(lobbyRequestRef).cancel().catch(() => {});
        remove(lobbyRequestRef).catch(() => {});
        lobby.remove();
        document.body.style.overflow = '';
        
        actualJoinWatchPartyRoom(roomCode, roomData);
      } else if (data.status === 'denied') {
        showToast("❌ Entrada recusada pelo anfitrião.", "error");
        statusUnsub();
        onDisconnect(lobbyRequestRef).cancel().catch(() => {});
        remove(lobbyRequestRef).catch(() => {});
        lobby.remove();
        document.body.style.overflow = '';
        window.history.replaceState({}, document.title, window.location.pathname);
        navigateTo('home');
      }
    });

    document.getElementById('btn-cancel-lobby-req').onclick = () => {
      statusUnsub();
      onDisconnect(lobbyRequestRef).cancel().catch(() => {});
      remove(lobbyRequestRef).catch(() => {});
      lobby.remove();
      document.body.style.overflow = '';
      window.history.replaceState({}, document.title, window.location.pathname);
      navigateTo('home');
    };
  }

  function setupHostLobbyListener(roomCode) {
    if (STATE.lobbyListener) {
      STATE.lobbyListener();
      STATE.lobbyListener = null;
    }

    let notifContainer = document.getElementById('lobby-notif-container');
    if (!notifContainer) {
      notifContainer = document.createElement('div');
      notifContainer.id = 'lobby-notif-container';
      notifContainer.className = 'lobby-notification-container';
      document.body.appendChild(notifContainer);
    }

    const lobbyRef = ref(db, `watch_parties/${roomCode}/lobby`);
    STATE.lobbyListener = onValue(lobbyRef, (snap) => {
      if (!STATE.roomActive || !STATE.isHost) {
        if (STATE.lobbyListener) {
          STATE.lobbyListener();
          STATE.lobbyListener = null;
        }
        return;
      }

      const requests = snap.val() || {};
      
      const activeCards = notifContainer.querySelectorAll('.lobby-notification-card');
      const activeCardIds = Array.from(activeCards).map(c => c.dataset.pid);

      // Remover cards de requisições que não são mais pendentes ou foram excluídas
      activeCards.forEach(card => {
        const pid = card.dataset.pid;
        if (!requests[pid] || requests[pid].status !== 'pending') {
          card.style.animation = 'none';
          card.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
          card.style.opacity = '0';
          card.style.transform = 'translateX(50px)';
          setTimeout(() => card.remove(), 250);
        }
      });

      // Adicionar novos cards de requisição
      Object.keys(requests).forEach(pid => {
        const req = requests[pid];
        if (req.status === 'pending' && !activeCardIds.includes(pid)) {
          playRoomSound('request');
          const card = document.createElement('div');
          card.className = 'lobby-notification-card';
          card.dataset.pid = pid;
          card.innerHTML = `
            <div class="lobby-notification-header">
              <img src="${req.avatar || PRESET_AVATARS[0].url}" class="lobby-notification-avatar">
              <div class="lobby-notification-info">
                <h5>Solicitação de Entrada</h5>
                <p><strong>${req.name}</strong> quer entrar na sala.</p>
              </div>
            </div>
            <div class="lobby-notification-actions">
              <button class="lobby-notification-btn deny" id="btn-lobby-deny-${pid}">Recusar</button>
              <button class="lobby-notification-btn accept" id="btn-lobby-accept-${pid}">Permitir</button>
            </div>
          `;
          notifContainer.appendChild(card);

          document.getElementById(`btn-lobby-deny-${pid}`).onclick = async () => {
            try {
              await update(ref(db, `watch_parties/${roomCode}/lobby/${pid}`), { status: 'denied' });
              showToast(`Entrada de ${req.name} recusada.`, "info");
            } catch(e) {
              console.error("Erro ao recusar entrada:", e);
            }
          };

          document.getElementById(`btn-lobby-accept-${pid}`).onclick = async () => {
            try {
              await update(ref(db, `watch_parties/${roomCode}/lobby/${pid}`), { status: 'approved' });
              showToast(`Entrada de ${req.name} aprovada!`, "success");
            } catch(e) {
              console.error("Erro ao aprovar entrada:", e);
            }
          };
        }
      });
    });
  }

  async function exitWatchPartyRoom(forceEnded = false) {
    if (!STATE.roomActive || !STATE.roomCode) return;
    
    showToast("Saindo da sala...", "info");
    const code = STATE.roomCode;

    if (STATE.hostSyncInterval) {
      clearInterval(STATE.hostSyncInterval);
      STATE.hostSyncInterval = null;
    }

    if (STATE.roomListener) {
      STATE.roomListener();
      STATE.roomListener = null;
    }
    if (STATE.chatListener) {
      STATE.chatListener();
      STATE.chatListener = null;
    }
    if (STATE.participantsListener) {
      STATE.participantsListener();
      STATE.participantsListener = null;
    }
    if (STATE.typingListener) {
      STATE.typingListener();
      STATE.typingListener = null;
    }
    if (STATE.lobbyListener) {
      STATE.lobbyListener();
      STATE.lobbyListener = null;
    }
    const notifContainer = document.getElementById('lobby-notif-container');
    if (notifContainer) notifContainer.remove();
    
    STATE.participantRegistered = false;

    closeVoiceChat();

    if (STATE.isHost) {
      // Host saindo: deleta a sala inteira diretamente
      try {
        await remove(ref(db, `watch_parties/${code}`));
        if (STATE.currentUser && STATE.currentProfile) {
          const historyItemRef = ref(db, `users/${STATE.currentUser.uid}/profiles/${STATE.currentProfile.id}/room_history/${code}`);
          await update(historyItemRef, {
            status: 'ended',
            endedAt: Date.now()
          });
        }
      } catch (e) {
        console.warn("Erro ao deletar sala ao sair:", e);
      }
    } else {
      // Convidado saindo: limpa apenas seus dados de participante
      if (STATE.currentProfile) {
        if (STATE.systemLeaveMsgId) {
          const systemLeaveMsgRef = ref(db, `watch_parties/${code}/chat/${STATE.systemLeaveMsgId}`);
          onDisconnect(systemLeaveMsgRef).cancel().catch(() => {});
          STATE.systemLeaveMsgId = null;
        }

        const systemMsgId = `sys_${Math.random().toString(36).substring(2, 10)}_${Date.now()}`;
        try {
          // Apenas tenta escrever se a sala ainda existir (para não recriar salas deletadas)
          const roomSnap = await get(ref(db, `watch_parties/${code}`));
          if (roomSnap.exists()) {
            await set(ref(db, `watch_parties/${code}/chat/${systemMsgId}`), {
              senderId: 'system',
              senderName: 'Sistema',
              senderAvatar: '',
              text: `🚪 ${STATE.currentProfile.name} saiu da sala.`,
              timestamp: Date.now()
            });
            await remove(ref(db, `watch_parties/${code}/participants/${STATE.currentProfile.id}`));
            await remove(ref(db, `watch_parties/${code}/typing/${STATE.currentProfile.id}`));
            
            // Atualizar lastActive da sala ao sair
            await set(ref(db, `watch_parties/${code}/lastActive`), Date.now());
          }
        } catch (e) {
          console.warn("Erro ao desregistrar participante:", e);
        }
      }

      // Se o convidado foi expulso porque o anfitrião encerrou a sala (forceEnded),
      // marcar no histórico como encerrada para não aparecer mais como ativa
      if (forceEnded && STATE.currentUser && STATE.currentProfile) {
        try {
          const historyItemRef = ref(db, `users/${STATE.currentUser.uid}/profiles/${STATE.currentProfile.id}/room_history/${code}`);
          await update(historyItemRef, {
            status: 'ended',
            endedAt: Date.now()
          });
        } catch (e) {
          console.warn("Erro ao atualizar histórico do convidado:", e);
        }
      }
    }

    STATE.roomActive = false;
    STATE.roomCode = null;
    STATE.isHost = false;
    STATE.unreadChatCount = 0;

    if (DOM.watchPartySidebar) DOM.watchPartySidebar.style.display = 'none';
    if (DOM.watchPartyFloatingControls) DOM.watchPartyFloatingControls.style.display = 'none';
    if (DOM.cinemaPauseScreen) DOM.cinemaPauseScreen.style.display = 'none';
    if (DOM.cinemaGuestBlocker) DOM.cinemaGuestBlocker.style.display = 'none';

    closeCinema();
    window.history.replaceState({}, document.title, window.location.pathname);
  }

  // ---------- Rooms Page & History ----------
  async function recordRoomHistory(roomCode, title, creatorName, status) {
    if (!STATE.currentUser || !STATE.currentProfile) return;
    try {
      const historyRef = ref(db, `users/${STATE.currentUser.uid}/profiles/${STATE.currentProfile.id}/room_history/${roomCode}`);
      await set(historyRef, {
        roomCode: roomCode,
        title: title,
        creatorName: creatorName,
        status: status,
        timestamp: Date.now()
      });
    } catch (e) {
      console.warn("Erro ao salvar histórico de salas:", e);
    }
  }

  async function renderRoomsPage() {
    const activeContainer = document.getElementById('active-rooms-list-container');
    const endedContainer = document.getElementById('ended-rooms-list-container');
    const paginationContainer = document.getElementById('ended-rooms-pagination');
    if (!activeContainer || !endedContainer || !STATE.currentUser || !STATE.currentProfile) return;

    activeContainer.innerHTML = `
      <div style="text-align: center; padding: 20px; color: var(--text-secondary);">
        <div style="margin: 0 auto 12px; width: 20px; height: 20px; border: 2px solid var(--accent-soft); border-top-color: var(--accent); border-radius: 50%; animation: spin 0.8s linear infinite;"></div>
        Verificando salas ativas...
      </div>
    `;
    endedContainer.innerHTML = '';
    if (paginationContainer) paginationContainer.innerHTML = '';

    try {
      const historyRef = ref(db, `users/${STATE.currentUser.uid}/profiles/${STATE.currentProfile.id}/room_history`);
      const snapshot = await get(historyRef);
      
      if (!snapshot.exists()) {
        activeContainer.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-muted); font-size:0.88rem;">Nenhuma sala ativa encontrada.</div>`;
        endedContainer.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-muted); font-size:0.88rem;">Nenhum histórico de salas encerradas.</div>`;
        return;
      }

      const historyData = snapshot.val();
      const rooms = Object.values(historyData).sort((a, b) => b.timestamp - a.timestamp);

      const activeRooms = [];
      const endedRooms = [];

      const checks = rooms.map(async (room) => {
        if (room.status === 'active') {
          // Verificar no banco global se a sala ainda existe
          const roomRef = ref(db, `watch_parties/${room.roomCode}`);
          const rSnap = await get(roomRef);
          if (rSnap.exists()) {
            const globalRoomData = rSnap.val();
            if (globalRoomData.hostName) {
              room.creatorName = globalRoomData.hostName;
            }
            if (globalRoomData.title) {
              room.title = globalRoomData.title;
            }
            
            // Atualizar no histórico do perfil de forma assíncrona
            update(ref(db, `users/${STATE.currentUser.uid}/profiles/${STATE.currentProfile.id}/room_history/${room.roomCode}`), {
              creatorName: room.creatorName,
              title: room.title
            }).catch(() => {});

            // Verificar se a sala tem participantes
            const participantsSnap = await get(ref(db, `watch_parties/${room.roomCode}/participants`));
            const hasParticipants = participantsSnap.exists() && Object.keys(participantsSnap.val()).length > 0;
            
            // Usar lastActive se existir (tempo da última desconexão), caso contrário usar a data de criação
            const lastActiveTime = globalRoomData.lastActive || room.timestamp;
            const isOld = Date.now() - lastActiveTime > 5 * 60 * 1000; // 5 minutos de inatividade total (sem ninguém)
            
            if (!hasParticipants && isOld) {
              // Sala existe, está vazia e inativa há mais de 5 minutos - deletar e mover para encerrada
              await remove(ref(db, `watch_parties/${room.roomCode}`));
              room.status = 'ended';
              room.endedAt = Date.now();
              await set(ref(db, `users/${STATE.currentUser.uid}/profiles/${STATE.currentProfile.id}/room_history/${room.roomCode}`), room);
              endedRooms.push(room);
            } else {
              activeRooms.push(room);
            }
          } else {
            // A sala foi encerrada! Atualizar no histórico do perfil
            room.status = 'ended';
            room.endedAt = Date.now();
            await set(ref(db, `users/${STATE.currentUser.uid}/profiles/${STATE.currentProfile.id}/room_history/${room.roomCode}`), room);
            endedRooms.push(room);
          }
        } else {
          endedRooms.push(room);
        }
      });

      await Promise.all(checks);

      // Renderizar salas ativas
      if (activeRooms.length === 0) {
        activeContainer.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-muted); font-size:0.88rem;">Nenhuma sala ativa no momento.</div>`;
      } else {
        // Ordenar ativas por mais recente
        activeRooms.sort((a,b) => b.timestamp - a.timestamp);
        activeContainer.innerHTML = activeRooms.map(room => {
          const dateStr = new Date(room.timestamp).toLocaleString('pt-BR');
          return `
            <div class="room-item-card">
              <div class="room-item-header">
                <div class="room-item-title-box">
                  <div class="room-item-icon-box">📺</div>
                  <div class="room-item-details">
                    <h4>${room.title}</h4>
                    <p>Sala: ${room.roomCode}</p>
                  </div>
                </div>
                <button class="btn btn-primary btn-small btn-rejoin-room" data-code="${room.roomCode}" style="padding: 8px 18px; font-size: 0.8rem;">Entrar</button>
              </div>
              <div class="room-item-body">
                <div class="room-meta-info">Anfitrião: <strong>${room.creatorName}</strong></div>
                <div style="display:flex; justify-content:space-between; align-items:center; margin-top: 8px;">
                  <span class="room-badge-active"><span class="pulse-dot"></span>Ativa agora</span>
                  <span style="font-size:0.75rem; color:var(--text-muted);">Acessada em: ${dateStr}</span>
                </div>
              </div>
            </div>
          `;
        }).join('');

        // Bind clique no botão Entrar
        activeContainer.querySelectorAll('.btn-rejoin-room').forEach(btn => {
          btn.onclick = () => {
            const code = btn.dataset.code;
            joinWatchPartyRoom(code);
          };
        });
      }

      // Função interna para desenhar a página de salas encerradas
      const renderEndedRoomsPage = (pageNumber) => {
        if (endedRooms.length === 0) {
          endedContainer.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-muted); font-size:0.88rem;">Nenhuma sala encerrada no histórico.</div>`;
          if (paginationContainer) paginationContainer.innerHTML = '';
          return;
        }

        // Ordenar encerradas por mais recente
        endedRooms.sort((a,b) => (b.endedAt || b.timestamp) - (a.endedAt || a.timestamp));

        const itemsPerPage = 5;
        const totalItems = endedRooms.length;
        const totalPages = Math.ceil(totalItems / itemsPerPage);

        if (pageNumber < 1) pageNumber = 1;
        if (pageNumber > totalPages) pageNumber = totalPages;
        STATE.endedRoomsCurrentPage = pageNumber;

        const startIndex = (pageNumber - 1) * itemsPerPage;
        const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
        const paginatedRooms = endedRooms.slice(startIndex, endIndex);

        endedContainer.innerHTML = paginatedRooms.map(room => {
          const dateStr = new Date(room.timestamp).toLocaleString('pt-BR');
          const endedDateStr = room.endedAt ? new Date(room.endedAt).toLocaleString('pt-BR') : 'Desconhecido';
          return `
            <div class="room-item-card ended-room">
              <div class="room-item-header">
                <div class="room-item-title-box">
                  <div class="room-item-icon-box">⏳</div>
                  <div class="room-item-details">
                    <h4>${room.title}</h4>
                    <p>Sala: ${room.roomCode}</p>
                  </div>
                </div>
                <span class="room-badge-ended">Encerrada</span>
              </div>
              <div class="room-item-body">
                <div class="room-meta-info">Criador: <strong>${room.creatorName}</strong></div>
                <div style="display:flex; flex-direction:column; gap:2px; font-size: 0.75rem; color: var(--text-muted); margin-top: 4px;">
                  <span>📅 Entrou em: ${dateStr}</span>
                  <span>🔒 Encerrada em: ${endedDateStr}</span>
                </div>
              </div>
            </div>
          `;
        }).join('');

        if (totalPages > 1 && paginationContainer) {
          let paginationHTML = '';
          
          // Botão Anterior
          const prevDisabled = pageNumber === 1 ? ' disabled' : '';
          paginationHTML += `<button class="pagination-btn${prevDisabled}" data-page="${pageNumber - 1}">‹</button>`;

          // Páginas com elipses
          const maxVisiblePages = 5;
          let startPage = Math.max(1, pageNumber - 2);
          let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
          
          if (endPage - startPage < maxVisiblePages - 1) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
          }

          if (startPage > 1) {
            paginationHTML += `<button class="pagination-btn" data-page="1">1</button>`;
            if (startPage > 2) {
              paginationHTML += `<span class="pagination-ellipsis">...</span>`;
            }
          }

          for (let p = startPage; p <= endPage; p++) {
            const activeClass = p === pageNumber ? ' active' : '';
            paginationHTML += `<button class="pagination-btn${activeClass}" data-page="${p}">${p}</button>`;
          }

          if (endPage < totalPages) {
            if (endPage < totalPages - 1) {
              paginationHTML += `<span class="pagination-ellipsis">...</span>`;
            }
            paginationHTML += `<button class="pagination-btn" data-page="${totalPages}">${totalPages}</button>`;
          }

          // Botão Próximo
          const nextDisabled = pageNumber === totalPages ? ' disabled' : '';
          paginationHTML += `<button class="pagination-btn${nextDisabled}" data-page="${pageNumber + 1}">›</button>`;

          paginationContainer.innerHTML = paginationHTML;

          paginationContainer.querySelectorAll('.pagination-btn').forEach(btn => {
            btn.onclick = () => {
              const targetPage = parseInt(btn.dataset.page);
              if (targetPage && targetPage !== STATE.endedRoomsCurrentPage) {
                renderEndedRoomsPage(targetPage);
              }
            };
          });
        } else if (paginationContainer) {
          paginationContainer.innerHTML = '';
        }
      };

      // Iniciar renderização na página correta
      renderEndedRoomsPage(STATE.endedRoomsCurrentPage || 1);

    } catch (err) {
      console.error("Erro ao renderizar salas:", err);
      activeContainer.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-muted);">Erro ao carregar salas.</div>`;
    }
  }

  // Helper to create a noise gate/voice activity detector to prevent feedback
  function applyNoiseGate(rawStream, onSpeakingChange) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return rawStream;

      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(rawStream);
      const destination = ctx.createMediaStreamDestination();
      const gainNode = ctx.createGain();
      const analyser = ctx.createAnalyser();

      analyser.fftSize = 256;
      const bufferLength = analyser.fftSize;
      const dataArray = new Uint8Array(bufferLength);

      source.connect(gainNode);
      gainNode.connect(destination);
      source.connect(analyser);

      let isSpeaking = false;
      let lastSpeakingTime = 0;
      // 12 is a good threshold: voice is usually > 15-20, while background leakage/humming is < 10
      const threshold = 12;
      const hangTime = 800; // ms to keep the gate open after user stops speaking to prevent cutting off words

      const intervalId = setInterval(() => {
        const activeTracks = rawStream.getTracks().filter(t => t.readyState === 'live');
        if (activeTracks.length === 0) {
          clearInterval(intervalId);
          ctx.close().catch(() => {});
          return;
        }

        if (activeTracks.some(t => !t.enabled)) {
          if (isSpeaking) {
            isSpeaking = false;
            gainNode.gain.setValueAtTime(0, ctx.currentTime);
            onSpeakingChange(false);
          }
          return;
        }

        analyser.getByteTimeDomainData(dataArray);

        let maxVal = 0;
        for (let i = 0; i < bufferLength; i++) {
          const val = Math.abs(dataArray[i] - 128);
          if (val > maxVal) {
            maxVal = val;
          }
        }

        const now = Date.now();
        if (maxVal > threshold) {
          lastSpeakingTime = now;
          if (!isSpeaking) {
            isSpeaking = true;
            gainNode.gain.setTargetAtTime(1.0, ctx.currentTime, 0.02);
            onSpeakingChange(true);
          }
        } else {
          if (isSpeaking && (now - lastSpeakingTime > hangTime)) {
            isSpeaking = false;
            gainNode.gain.setTargetAtTime(0.0, ctx.currentTime, 0.15);
            onSpeakingChange(false);
          }
        }
      }, 50);

      const gatedStream = destination.stream;
      gatedStream.audioContext = ctx;
      gatedStream.intervalId = intervalId;
      gatedStream.gainNode = gainNode;

      return gatedStream;
    } catch (e) {
      console.warn("Error creating noise gate:", e);
      return rawStream;
    }
  }

  // ---------- WebRTC voice mesh functions ----------
  function syncVoiceConnections(participants, myId) {
    if (!STATE.peerMuteStates) STATE.peerMuteStates = {};

    const myParticipant = participants[myId];
    const myMicActive = myParticipant ? (myParticipant.micActive === true) : false;
    const myLastMicActive = STATE.myLastMicActiveState === true;
    const myMicStateChanged = myMicActive !== myLastMicActive;
    STATE.myLastMicActiveState = myMicActive;

    Object.keys(participants).forEach(pid => {
      if (pid === myId) return;
      
      const p = participants[pid];
      const micActive = p.micActive === true;
      const lastMicActive = STATE.peerMuteStates[pid] === true;

      // Se mudou o estado do microfone dele OU o meu próprio estado do microfone mudou, recria a conexão para negociar o áudio
      const shouldReconnect = (micActive !== lastMicActive) || myMicStateChanged;
      if (shouldReconnect && STATE.peerConnections[pid]) {
        console.log(`[WebRTC] Estado do microfone mudou (Peer ${pid}: ${lastMicActive} -> ${micActive}, Meu: ${myLastMicActive} -> ${myMicActive}). Recriando conexão.`);
        closePeerConnection(pid);
      }
      
      STATE.peerMuteStates[pid] = micActive;

      if (!STATE.peerConnections[pid]) {
        const isInitiator = myId < pid;
        setupPeerConnection(pid, isInitiator);
      }
    });

    // Fechar conexões de quem saiu
    Object.keys(STATE.peerConnections).forEach(pid => {
      if (!participants[pid]) {
        closePeerConnection(pid);
        if (STATE.peerMuteStates) delete STATE.peerMuteStates[pid];
      }
    });
  }

  async function setupPeerConnection(targetPid, isInitiator) {
    if (STATE.peerConnections[targetPid]) return;

    console.log(`[WebRTC] Criando conexão com ${targetPid}. Iniciador: ${isInitiator}`);
    
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    });
    
    STATE.peerConnections[targetPid] = pc;
    STATE.voiceUnsubscribers[targetPid] = STATE.voiceUnsubscribers[targetPid] || [];

    // Se já temos stream local, adiciona a track
    if (STATE.localVoiceStream) {
      STATE.localVoiceStream.getTracks().forEach(track => {
        pc.addTrack(track, STATE.localVoiceStream);
      });
    }

    // Ao receber track remota
    pc.ontrack = (event) => {
      console.log(`[WebRTC] Recebeu stream de áudio de ${targetPid}`);
      let audio = STATE.remoteAudios[targetPid];
      if (!audio) {
        audio = document.createElement('audio');
        audio.autoplay = true;
        audio.style.display = 'none';
        document.body.appendChild(audio);
        STATE.remoteAudios[targetPid] = audio;
      }
      audio.srcObject = event.streams[0];
      audio.play().catch(e => console.warn("[WebRTC] Erro ao reproduzir áudio remetente:", e));
    };

    const myId = STATE.currentProfile.id;
    const roomCode = STATE.roomCode;

    // Enviar ICE Candidates locais
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        const role = isInitiator ? 'ice_initiator' : 'ice_receiver';
        const candId = `cand_${Math.random().toString(36).substring(2, 10)}`;
        const refPath = isInitiator 
          ? `watch_parties/${roomCode}/signals/${myId}/${targetPid}/ice_initiator/${candId}`
          : `watch_parties/${roomCode}/signals/${targetPid}/${myId}/ice_receiver/${candId}`;
        
        set(ref(db, refPath), JSON.stringify(event.candidate)).catch(e => {});
      }
    };

    // Escutar ICE Candidates do outro lado
    const otherRolePath = isInitiator
      ? `watch_parties/${roomCode}/signals/${myId}/${targetPid}/ice_receiver`
      : `watch_parties/${roomCode}/signals/${targetPid}/${myId}/ice_initiator`;
      
    const otherIceRef = ref(db, otherRolePath);
    // Escutar adição de ICE
    const unsubIce = onValue(otherIceRef, (snap) => {
      if (snap.exists()) {
        const candidates = snap.val();
        Object.keys(candidates).forEach(key => {
          try {
            const cand = JSON.parse(candidates[key]);
            pc.addIceCandidate(new RTCIceCandidate(cand)).catch(e => {});
          } catch(e){}
        });
      }
    });
    STATE.voiceUnsubscribers[targetPid].push(unsubIce);

    if (isInitiator) {
      // Cria oferta
      try {
        const offer = await pc.createOffer({ offerToReceiveAudio: true });
        await pc.setLocalDescription(offer);
        
        // Grava no Firebase
        await set(ref(db, `watch_parties/${roomCode}/signals/${myId}/${targetPid}/offer`), JSON.stringify(offer));
        
        // Escuta a resposta
        const answerRef = ref(db, `watch_parties/${roomCode}/signals/${myId}/${targetPid}/answer`);
        const unsubAnswer = onValue(answerRef, async (snap) => {
          if (snap.exists()) {
            const answer = JSON.parse(snap.val());
            if (pc.signalingState === 'have-local-offer') {
              await pc.setRemoteDescription(new RTCSessionDescription(answer));
              if (unsubAnswer) {
                unsubAnswer();
              } else {
                setTimeout(() => { if (unsubAnswer) unsubAnswer(); }, 50);
              }
            }
          }
        });
        STATE.voiceUnsubscribers[targetPid].push(unsubAnswer);
      } catch (err) {
        console.error("[WebRTC] Erro ao criar oferta:", err);
      }
    } else {
      // Escuta a oferta
      const offerRef = ref(db, `watch_parties/${roomCode}/signals/${targetPid}/${myId}/offer`);
      const unsubOffer = onValue(offerRef, async (snap) => {
        if (snap.exists()) {
          const offer = JSON.parse(snap.val());
          try {
            if (unsubOffer) {
              unsubOffer();
            } else {
              setTimeout(() => { if (unsubOffer) unsubOffer(); }, 50);
            }
            await pc.setRemoteDescription(new RTCSessionDescription(offer));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            
            // Grava resposta
            await set(ref(db, `watch_parties/${roomCode}/signals/${targetPid}/${myId}/answer`), JSON.stringify(answer));
          } catch (err) {
            console.error("[WebRTC] Erro ao responder oferta:", err);
          }
        }
      });
      STATE.voiceUnsubscribers[targetPid].push(unsubOffer);
    }
  }

  function reconnectAllVoicePeers() {
    const pids = Object.keys(STATE.peerConnections);
    pids.forEach(pid => {
      closePeerConnection(pid);
    });
    // E reconecta
    const participantsRef = ref(db, `watch_parties/${STATE.roomCode}/participants`);
    get(participantsRef).then(snap => {
      if (snap.exists() && STATE.roomActive && STATE.currentProfile) {
        syncVoiceConnections(snap.val(), STATE.currentProfile.id);
      }
    });
  }

  function closePeerConnection(pid) {
    // Unsubscribe from Firebase listeners for this peer
    if (STATE.voiceUnsubscribers && STATE.voiceUnsubscribers[pid]) {
      STATE.voiceUnsubscribers[pid].forEach(unsub => {
        try { unsub(); } catch(e){}
      });
      delete STATE.voiceUnsubscribers[pid];
    }

    const pc = STATE.peerConnections[pid];
    if (pc) {
      try { pc.close(); } catch(e){}
      delete STATE.peerConnections[pid];
    }
    const audio = STATE.remoteAudios[pid];
    if (audio) {
      try { audio.remove(); } catch(e){}
      delete STATE.remoteAudios[pid];
    }
    
    // Limpar sinalização no Firebase se fomos o iniciador
    if (STATE.currentProfile && STATE.roomCode) {
      const myId = STATE.currentProfile.id;
      if (myId < pid) {
        remove(ref(db, `watch_parties/${STATE.roomCode}/signals/${myId}/${pid}`)).catch(e => {});
      }
    }
  }

  function closeVoiceChat() {
    Object.keys(STATE.peerConnections).forEach(pid => {
      closePeerConnection(pid);
    });
    STATE.peerConnections = {};
    STATE.remoteAudios = {};
    STATE.voiceUnsubscribers = {};
    if (STATE.localVoiceStream) {
      try {
        if (STATE.localVoiceStream.intervalId) {
          clearInterval(STATE.localVoiceStream.intervalId);
        }
        if (STATE.localVoiceStream.audioContext) {
          STATE.localVoiceStream.audioContext.close().catch(() => {});
        }
      } catch(e){}
      try {
        STATE.localVoiceStream.getTracks().forEach(track => track.stop());
      } catch(e){}
      if (STATE.localVoiceStream.rawStream) {
        try {
          STATE.localVoiceStream.rawStream.getTracks().forEach(track => track.stop());
        } catch(e){}
      }
      STATE.localVoiceStream = null;
    }
    STATE.isMicActive = false;
    STATE.myLastSpeakingState = false;
  }

  function renderFavoritesPage() {
    const grid = document.getElementById('favorites-grid-all');
    const emptyState = document.getElementById('favorites-empty-state');
    if (!grid || !emptyState) return;

    grid.innerHTML = '';

    if (STATE.favorites.length === 0) {
      emptyState.style.display = 'block';
      grid.style.display = 'none';
      return;
    }

    emptyState.style.display = 'none';
    grid.style.display = 'grid';

    grid.innerHTML = STATE.favorites.map((item, i) => createCardHTML(item, i, item.media_type || 'movie')).join('');
    attachCardEvents(grid);
  }

  // ---------- Watchlist / Favorites Management ----------
  async function toggleFavorite(movie) {
    if (!STATE.currentUser || !STATE.currentProfile) return;

    const idx = STATE.favorites.findIndex(item => Number(item.id) === Number(movie.id));
    const title = movie.title || movie.name;
    const itemRef = ref(db, `users/${STATE.currentUser.uid}/profiles/${STATE.currentProfile.id}/favorites/${movie.id}`);

    try {
      if (idx > -1) {
        STATE.favorites.splice(idx, 1);
        await remove(itemRef);
        showToast(`"${title}" removido da Minha Lista.`, 'info');
      } else {
        const favItem = {
          id: movie.id,
          title: title,
          name: movie.name || movie.title,
          poster_path: movie.poster_path,
          backdrop_path: movie.backdrop_path,
          vote_average: movie.vote_average,
          release_date: movie.release_date || movie.first_air_date,
          first_air_date: movie.first_air_date || movie.release_date,
          media_type: movie.media_type || (movie.title ? 'movie' : 'tv')
        };
        STATE.favorites.push(favItem);
        await set(itemRef, favItem);
        showToast(`"${title}" adicionado à Minha Lista!`, 'success');
      }

      updateFavoriteBtnState(movie.id);
      if (STATE.currentPage === 'home') renderHome();
    } catch (err) {
      console.error("Error toggling favorite in Firebase:", err);
    }
  }

  function updateFavoriteBtnState(movieId) {
    const isFavorite = STATE.favorites.some(item => Number(item.id) === Number(movieId));
    const heart = DOM.modalFavoriteBtn.querySelector('.heart-icon');
    
    if (isFavorite) {
      DOM.modalFavoriteBtn.classList.add('btn-primary');
      DOM.modalFavoriteBtn.classList.remove('btn-secondary');
      DOM.modalFavoriteText.textContent = 'Na Minha Lista';
      if (heart) heart.setAttribute('fill', 'currentColor');
    } else {
      DOM.modalFavoriteBtn.classList.remove('btn-primary');
      DOM.modalFavoriteBtn.classList.add('btn-secondary');
      DOM.modalFavoriteText.textContent = 'Minha Lista';
      if (heart) heart.setAttribute('fill', 'none');
    }
  }


  // Generates Netflix-style movie poster grid in the background of the auth screen
  function generateAuthBackdrop() {
    const backdrop = document.querySelector('.auth-backdrop');
    if (!backdrop) return;

    const posters = [
      "https://image.tmdb.org/t/p/w342/nCbkOyOMTEwlEV0LtCObySSRFhk.jpg", // Interestelar
      "https://image.tmdb.org/t/p/w342/oJagOzBu9Rdd9BrciseCm3U3MCU.jpg", // O Poderoso Chefão
      "https://image.tmdb.org/t/p/w342/qJ2tW6WMUDux911BytUESw3KFkt.jpg", // Batman: O Cavaleiro das Trevas
      "https://image.tmdb.org/t/p/w342/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg", // Clube da Luta
      "https://image.tmdb.org/t/p/w342/ljsZTbVsrQSqZgWeep2B1QiDKuh.jpg", // Inception
      "https://image.tmdb.org/t/p/w342/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg", // Matrix
      "https://image.tmdb.org/t/p/w342/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg", // Parasita
      "https://image.tmdb.org/t/p/w342/q6725aR8Zs4IwGMXzZT2CBlKAU.jpg", // Vingadores: Ultimato
      "https://image.tmdb.org/t/p/w342/d5NXSklXo0qyIYkgV94XAgMIckC.jpg", // Duna
      "https://image.tmdb.org/t/p/w342/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg", // Oppenheimer
      "https://image.tmdb.org/t/p/w342/49WJfeN0moxb9IPfGn8AIqMGskD.jpg", // Stranger Things
      "https://image.tmdb.org/t/p/w342/ztkUQFLlC19CCMYHW73GM6EQ3GP.jpg", // Breaking Bad
      "https://image.tmdb.org/t/p/w342/7vjaCdMw15FEbXyLQTVa04URsPm.jpg", // The Witcher
      "https://image.tmdb.org/t/p/w342/vUUqzWa2LnHIVqkaKVlVGkVcZIW.jpg", // Peaky Blinders
      "https://image.tmdb.org/t/p/w342/vZloFAK7NmvMGKE7LsyBGSNiVJt.jpg", // John Wick 4
      "https://image.tmdb.org/t/p/w342/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg", // Blade Runner 2049
      "https://image.tmdb.org/t/p/w342/z2yahl2uefxDCl0nogcRBstwruJ.jpg", // A Casa do Dragão
      "https://image.tmdb.org/t/p/w342/2cxhvwyEwRlysAmRH4iodkvo0z5.jpg", // Gladiador II
      "https://image.tmdb.org/t/p/w342/dDlEmuJpt0GhiD43596g5q17Z17.jpg", // Squid Game
      "https://image.tmdb.org/t/p/w342/9PF5wZ1wNJaf06m5UFgKqnEDiXS.jpg", // Wednesday
      "https://image.tmdb.org/t/p/w342/uKvH5j2tnVRS8cuQ1zN547rmiNi.jpg", // The Last of Us
      "https://image.tmdb.org/t/p/w342/t6jnd21H6jZ58nui0tF07n15Jyq.jpg", // Avatar 2
      "https://image.tmdb.org/t/p/w342/iiZZN643b6R1w8K2xC4UI29z7uW.jpg", // Spider-Man
      "https://image.tmdb.org/t/p/w342/ekZobSpt12JXT36vU310j7RiiC5.jpg", // Lucifer
      "https://image.tmdb.org/t/p/w342/fqldE2601pHRv23I75AvU36J6q7.jpg", // Arcane
      "https://image.tmdb.org/t/p/w342/reks5n6m653scQvHryW5a4857bB.jpg", // La Casa de Papel
      "https://image.tmdb.org/t/p/w342/5V1m1UGcwb2oM8p8ZE8Qv58v5H.jpg", // Lupin
      "https://image.tmdb.org/t/p/w342/apbrggSuBzY9q922C0n9P1XoXWb.jpg", // Dark
      "https://image.tmdb.org/t/p/w342/j57Z5TDhnv9hIMJHm136y2676xt.jpg", // Euphoria
      "https://image.tmdb.org/t/p/w342/f496sduzlmvP5lu23o968S56RNg.jpg", // One Piece
      "https://image.tmdb.org/t/p/w342/3bhkrj6PjOqabNmjjgk0U751AeW.jpg", // Naruto
      "https://image.tmdb.org/t/p/w342/h8g6Q03z41mZ6kgvgvzV1045vlg.jpg", // Death Note
      "https://image.tmdb.org/t/p/w342/xOMo8NET4x0uJZ6Imvhk4cwjPvY.jpg"  // Demon Slayer
    ];

    // No celular/WebView usa menos linhas para economizar memória e CPU
    const isMobile = window.innerWidth <= 768 || /Android|iPhone|iPad/i.test(navigator.userAgent);
    const numRows = isMobile ? 3 : 5;
    let gridHtml = '<div class="auth-poster-grid">';

    for (let r = 0; r < numRows; r++) {
      const rowPosters = [...posters];
      const shift = r * 7;
      for (let s = 0; s < shift; s++) {
        rowPosters.push(rowPosters.shift());
      }

      const doubled = [...rowPosters, ...rowPosters];
      const duration = 65 + r * 12;

      gridHtml += `<div class="auth-poster-row" style="animation-duration: ${duration}s; animation-direction: ${r % 2 === 0 ? 'normal' : 'reverse'}">`;
      doubled.forEach(url => {
        gridHtml += `<img src="${url}" alt="Poster" loading="lazy" onerror="this.style.display='none'">`;
      });
      gridHtml += '</div>';
    }

    gridHtml += '</div>';
    gridHtml += '<div class="auth-backdrop-overlay"></div>';

    backdrop.innerHTML = gridHtml;
  }

  // ============ SISTEMA DE CONQUISTAS & INSÍGNIAS (TROPHY & BADGES SYSTEM v2) ============
  const CONQUISTAS_CATALOGO = [
    {
      id: 'stranger_phone',
      nome: 'Detetive de Hawkins',
      categoria: 'Stranger Things',
      grupo: 'series',
      descricao: 'Descubra a verdade sobre o desaparecimento e conecte-se com o outro lado.',
      dica: 'Assista a episódios de Stranger Things no catálogo.',
      imagem: 'assets/badges/stranger_phone.jpg',
      raridade: 'ouro',
      xp: 50,
      tmdbId: 66732
    },
    {
      id: 'demogorgon',
      nome: 'Pesadelo do Mundo Invertido',
      categoria: 'Stranger Things',
      grupo: 'series',
      descricao: 'Encare de frente a criatura mais aterrorizante da dimensão paralela.',
      dica: 'Assista a 3 episódios seguidos de Stranger Things sem fechar o player.',
      imagem: 'assets/badges/demogorgon.jpg',
      raridade: 'platina',
      xp: 100,
      tmdbId: 66732,
      metaProgresso: { label: 'episódios seguidos', target: 3, get: (st) => (STATE.sessionSeriesStreaks && STATE.sessionSeriesStreaks[66732]) || st.strangerStreakMax || 0 }
    },
    {
      id: 'coruja_noturna',
      nome: 'Coruja Noturna',
      categoria: 'Hábitos',
      grupo: 'habitos',
      descricao: 'Os melhores segredos do cinema são revelados quando a cidade inteira dorme.',
      dica: 'Assista a um filme, série ou desenho entre 02h e 05h da madrugada.',
      imagem: 'assets/badges/coruja_noturna.jpg',
      raridade: 'prata',
      xp: 25
    },
    {
      id: 'tunel_tempo',
      nome: 'Túnel do Tempo',
      categoria: 'Clássicos',
      grupo: 'filmes',
      descricao: 'Uma viagem nostálgica à era de ouro do cinema em fita magnética.',
      dica: 'Assista a um filme, série ou desenho lançado antes de 1980.',
      imagem: 'assets/badges/tunel_tempo.jpg',
      raridade: 'ouro',
      xp: 50
    },
    {
      id: 'maratona',
      nome: 'Ainda Está Assistindo?',
      categoria: 'Hábitos',
      grupo: 'habitos',
      descricao: 'O sofá virou seu trono e a pipoca nunca acaba! Maratonista de elite.',
      dica: 'Assista a 5 episódios consecutivos sem sair do player.',
      imagem: 'assets/badges/maratona.jpg',
      raridade: 'ouro',
      xp: 50,
      metaProgresso: { label: 'episódios seguidos', target: 5, get: (st) => Math.max(STATE.sessionConsecutiveEpisodes || 0, st.maxStreak || 0) }
    },
    {
      id: 'composto_v',
      nome: 'Composto V',
      categoria: 'The Boys',
      grupo: 'series',
      descricao: 'Você sobreviveu à dose do soro azul neon mais perigoso da Vought!',
      dica: 'Assista à série The Boys no catálogo.',
      imagem: 'assets/badges/composto_v.jpg',
      raridade: 'platina',
      xp: 100,
      tmdbId: 76479
    },
    {
      id: 'heisenberg',
      nome: 'O Químico Lendário',
      categoria: 'Breaking Bad',
      grupo: 'series',
      descricao: 'Diga meu nome! Você testemunhou a ascensão do maior império do deserto.',
      dica: 'Assista à série Breaking Bad no catálogo.',
      imagem: 'assets/badges/heisenberg.jpg',
      raridade: 'platina',
      xp: 100,
      tmdbId: 1396
    },
    {
      id: 'armadura_ouro',
      nome: 'Cavaleiro de Ouro',
      categoria: 'Saint Seiya',
      grupo: 'animacao',
      descricao: 'Eleve seu cosmo até o infinito e vista a sagrada Armadura de Ouro!',
      dica: 'Assista ou leia Saint Seiya (Cavaleiros do Zodíaco).',
      imagem: 'assets/badges/armadura_ouro.jpg',
      raridade: 'ouro',
      xp: 75
    },
    {
      id: 'esfera_dragao',
      nome: 'Guerreiro Z Lendário',
      categoria: 'Desenhos & Animes',
      grupo: 'animacao',
      descricao: 'Reúna as 7 Esferas e desperte o poder dos maiores animes e desenhos da galáxia!',
      dica: 'Assista a qualquer anime ou desenho animado do catálogo.',
      imagem: 'assets/badges/esfera_dragao.jpg',
      raridade: 'ouro',
      xp: 50
    },
    {
      id: 'estreia_cinema',
      nome: 'Na Crista da Onda',
      categoria: 'Lançamentos',
      grupo: 'filmes',
      descricao: 'Sempre na frente! Você assistiu a uma das grandes estreias e lançamentos recentes.',
      dica: 'Assista a qualquer filme ou série lançamento recente (a partir de 2024).',
      imagem: 'assets/badges/estreia_cinema.jpg',
      raridade: 'ouro',
      xp: 50
    },
    // --- Conquistas de Marco (baseadas no histórico real de filmes, séries e desenhos) ---
    {
      id: 'primeira_sessao',
      nome: 'Luz, Câmera, Ação!',
      categoria: 'Filmes',
      grupo: 'filmes',
      descricao: 'Sua primeira sessão de cinema na DarkFlix. Prepare a pipoca!',
      dica: 'Assista ao seu primeiro filme no catálogo.',
      icone: '🎬',
      raridade: 'prata',
      xp: 25,
      metaProgresso: { label: 'filme', target: 1, get: (st) => Object.keys(st.movies || {}).length }
    },
    {
      id: 'cinefilo_5',
      nome: 'Cinéfilo de Carteirinha',
      categoria: 'Filmes',
      grupo: 'filmes',
      descricao: 'Cinco histórias diferentes na bagagem. O cinema já corre nas suas veias!',
      dica: 'Assista a 5 filmes diferentes no catálogo.',
      icone: '🍿',
      raridade: 'ouro',
      xp: 75,
      metaProgresso: { label: 'filmes', target: 5, get: (st) => Object.keys(st.movies || {}).length }
    },
    {
      id: 'viciado_series',
      nome: 'Maratonista de Séries',
      categoria: 'Séries',
      grupo: 'series',
      descricao: 'Você não resiste a um bom suspense de fim de episódio.',
      dica: 'Assista a 3 séries diferentes no catálogo.',
      icone: '📺',
      raridade: 'ouro',
      xp: 75,
      metaProgresso: { label: 'séries', target: 3, get: (st) => Object.keys(st.series || {}).length }
    },
    {
      id: 'mestre_episodios',
      nome: 'Mestre das Temporadas',
      categoria: 'Séries',
      grupo: 'series',
      descricao: 'Dez episódios assistidos! Já pode dar spoiler com responsabilidade.',
      dica: 'Assista a 10 episódios diferentes de séries ou animes.',
      icone: '🔥',
      raridade: 'platina',
      xp: 120,
      metaProgresso: { label: 'episódios', target: 10, get: (st) => Object.keys(st.episodes || {}).length }
    },
    {
      id: 'universo_animado',
      nome: 'Fã de Desenhos & Animes',
      categoria: 'Desenhos & Animes',
      grupo: 'animacao',
      descricao: 'Do Japão aos clássicos da infância: a animação nunca sai de moda!',
      dica: 'Assista a 3 animes ou desenhos animados diferentes.',
      icone: '⚡',
      raridade: 'ouro',
      xp: 75,
      metaProgresso: { label: 'animes/desenhos', target: 3, get: (st) => Object.keys(st.animes || {}).length }
    },
    {
      id: 'explorador_darkflix',
      nome: 'Explorador DarkFlix',
      categoria: 'Exploração',
      grupo: 'habitos',
      descricao: 'Domínio completo do catálogo: filme, série e desenho/anime!',
      dica: 'Assista a pelo menos 1 filme, 1 série e 1 anime/desenho.',
      icone: '👑',
      raridade: 'platina',
      xp: 150,
      metaProgresso: {
        label: 'formatos',
        target: 3,
        get: (st) =>
          (Object.keys(st.movies || {}).length > 0 ? 1 : 0) +
          (Object.keys(st.series || {}).length > 0 ? 1 : 0) +
          (Object.keys(st.animes || {}).length > 0 ? 1 : 0)
      }
    },
    {
      id: 'terror_noite',
      nome: 'Sangue Frio',
      categoria: 'Terror',
      grupo: 'filmes',
      descricao: 'Você encarou os maiores pesadelos do cinema sem piscar nem fechar os olhos.',
      dica: 'Assista a qualquer filme ou série do gênero Terror.',
      icone: '💀',
      raridade: 'ouro',
      xp: 80
    },
    {
      id: 'heroi_acao',
      nome: 'Adrenalina Pura',
      categoria: 'Ação',
      grupo: 'filmes',
      descricao: 'Explosões, perseguições e cenas de tirar o fôlego do início ao fim!',
      dica: 'Assista a qualquer filme ou série do gênero Ação.',
      icone: '⚔️',
      raridade: 'prata',
      xp: 50
    },
    {
      id: 'mestre_tempo',
      nome: 'Maratonista Profissional',
      categoria: 'Hábitos',
      grupo: 'habitos',
      descricao: 'Uma hora inteira mergulhado em grandes histórias na DarkFlix!',
      dica: 'Acumule 60 minutos de reprodução ativa no player.',
      icone: '⏱️',
      raridade: 'platina',
      xp: 150,
      metaProgresso: { label: 'min', target: 60, get: (st) => Number(st.totalMinutes) || 0 }
    },
    {
      id: 'leitor_sagrado',
      nome: 'Guardião dos Quadrinhos',
      categoria: 'Livros & HQs',
      grupo: 'habitos',
      descricao: 'Nem só de tela vive um fã: você explorou a biblioteca DarkFlix!',
      dica: 'Leia pelo menos 1 livro ou HQ no leitor DarkFlix.',
      icone: '📖',
      raridade: 'prata',
      xp: 50,
      metaProgresso: { label: 'leitura', target: 1, get: (st) => Object.keys(st.books || {}).length }
    },
    // --- Watch Party & Canais 24h ---
    {
      id: 'sessao_grupo',
      nome: 'Cinema com Amigos',
      categoria: 'Watch Party',
      grupo: 'habitos',
      descricao: 'Porque assistir junto é sempre melhor! Você estreou uma sessão no Watch Party.',
      dica: 'Crie ou entre em uma sala do Watch Party.',
      icone: '🎟️',
      raridade: 'ouro',
      xp: 80,
      metaProgresso: { label: 'sala', target: 1, get: (st) => Object.keys(st.watchParties || {}).length }
    },
    {
      id: 'anfitriao_noite',
      nome: 'Anfitrião da Noite',
      categoria: 'Watch Party',
      grupo: 'habitos',
      descricao: 'A sala de cinema oficial da turma! Três sessões compartilhadas na conta.',
      dica: 'Participe de 3 salas diferentes do Watch Party.',
      icone: '🥂',
      raridade: 'platina',
      xp: 120,
      metaProgresso: { label: 'salas', target: 3, get: (st) => Object.keys(st.watchParties || {}).length }
    },
    {
      id: 'zapeador_24h',
      nome: 'Zapeador 24h',
      categoria: 'Canais 24h',
      grupo: 'habitos',
      descricao: 'Passando pelos canais ao vivo como um verdadeiro clássico da TV!',
      dica: 'Assista a 3 canais 24h diferentes por pelo menos 1 minuto cada.',
      icone: '📡',
      raridade: 'prata',
      xp: 50,
      metaProgresso: { label: 'canais', target: 3, get: (st) => Object.keys(st.channels || {}).length }
    },
    // --- Troféus Secretos (??? estilo PlayStation) ---
    {
      id: 'secreta_epico',
      nome: 'Fôlego de Titã',
      categoria: 'Secreta',
      grupo: 'filmes',
      secreta: true,
      descricao: 'Você encarou um verdadeiro épico do cinema com 3 horas ou mais de duração!',
      dica: 'Assista a um filme com duração de 180 minutos (3 horas) ou mais.',
      icone: '🏛️',
      raridade: 'ouro',
      xp: 80
    },
    {
      id: 'secreta_ecletico',
      nome: 'Camaleão do Cinema',
      categoria: 'Secreta',
      grupo: 'habitos',
      secreta: true,
      descricao: 'Mente aberta! Você explorou 3 gêneros diferentes no mesmo dia.',
      dica: 'Assista a produções de 3 gêneros diferentes no mesmo dia.',
      icone: '🎭',
      raridade: 'ouro',
      xp: 70
    },
    {
      id: 'secreta_festas',
      nome: 'Sessão Especial',
      categoria: 'Secreta',
      grupo: 'habitos',
      secreta: true,
      descricao: 'Nada melhor do que um bom filme em uma data comemorativa inesquecível!',
      dica: 'Assista algo na DarkFlix no Halloween, Natal ou Ano Novo.',
      icone: '🎉',
      raridade: 'platina',
      xp: 100
    }
  ];

  // Níveis e patentes baseados no XP acumulado (total máximo: 2.000 XP)
  const CONQUISTAS_NIVEIS = [
    { level: 1, minXp: 0, nome: 'Espectador' },
    { level: 2, minXp: 150, nome: 'Cinéfilo' },
    { level: 3, minXp: 400, nome: 'Crítico' },
    { level: 4, minXp: 750, nome: 'Maratonista' },
    { level: 5, minXp: 1200, nome: 'Mestre da Tela' },
    { level: 6, minXp: 1750, nome: 'Lenda DarkFlix' }
  ];

  // Helper seguro contra XSS em textos dinâmicos dentro de templates HTML
  function escapeHtmlAch(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Emblemas metálicos SVG 3D exclusivos (qualidade idêntica em PC, celular e TV Box)
  function obterSvgEmblema(c) {
    const palettes = {
      platina: { rim1: '#e0f2fe', rim2: '#38bdf8', rim3: '#0c4a6e', bg1: '#1e293b', bg2: '#090d16', accent: '#bae6fd', glow: '#38bdf8' },
      ouro:    { rim1: '#fef3c7', rim2: '#f59e0b', rim3: '#78350f', bg1: '#3b290b', bg2: '#0e0b06', accent: '#fde68a', glow: '#fbbf24' },
      prata:   { rim1: '#f9fafb', rim2: '#9ca3af', rim3: '#374151', bg1: '#272b35', bg2: '#0b0d12', accent: '#f3f4f6', glow: '#d1d5db' }
    };
    const p = palettes[c.raridade] || palettes.ouro;
    const uid = `dfx_${c.id}`;
    const glyphs = {
      primeira_sessao: `<rect x="34" y="42" width="52" height="38" rx="6" fill="url(#${uid}_g)" stroke="${p.rim3}" stroke-width="2"/><path d="M34 52h52M46 42l-6 10M60 42l-6 10M74 42l-6 10" stroke="${p.bg2}" stroke-width="4" stroke-linecap="round"/><polygon points="55,60 55,74 68,67" fill="${p.bg2}"/>`,
      cinefilo_5: `<path d="M39 54h42l-5 30H44z" fill="url(#${uid}_g)" stroke="${p.rim3}" stroke-width="2"/><path d="M51 54l2 30M69 54l-2 30M60 54v30" stroke="${p.bg2}" stroke-width="3" opacity="0.55"/><circle cx="48" cy="45" r="8" fill="${p.accent}"/><circle cx="60" cy="40" r="9" fill="#fff"/><circle cx="72" cy="45" r="8" fill="${p.accent}"/><circle cx="54" cy="49" r="6" fill="${p.rim2}"/><circle cx="66" cy="49" r="6" fill="${p.rim2}"/>`,
      viciado_series: `<rect x="30" y="38" width="60" height="42" rx="8" fill="url(#${uid}_g)" stroke="${p.rim3}" stroke-width="2"/><rect x="37" y="45" width="46" height="28" rx="4" fill="${p.bg2}"/><polygon points="55,52 55,66 69,59" fill="${p.accent}"/><path d="M46 86h28M60 80v6" stroke="${p.accent}" stroke-width="4" stroke-linecap="round"/>`,
      mestre_episodios: `<path d="M60 28c6 12 20 19 20 35 0 13-9 23-20 23s-20-10-20-23c0-8 4-15 9-20 0 6 4 10 4 10s-1-13 7-25z" fill="url(#${uid}_g)" stroke="${p.rim3}" stroke-width="1.5"/><path d="M60 52c4 7 9 11 9 18 0 6-4 10-9 10s-9-4-9-10c0-5 3-10 9-18z" fill="#fff" opacity="0.88"/>`,
      universo_animado: `<polygon points="65,24 38,64 56,64 51,94 82,52 63,52" fill="url(#${uid}_g)" stroke="${p.rim3}" stroke-width="2" stroke-linejoin="round"/><circle cx="42" cy="36" r="2.5" fill="#fff"/><circle cx="80" cy="78" r="2" fill="${p.accent}"/>`,
      explorador_darkflix: `<path d="M30 74l6-30 16 14 8-24 8 24 16-14 6 30z" fill="url(#${uid}_g)" stroke="${p.rim3}" stroke-width="2" stroke-linejoin="round"/><rect x="32" y="76" width="56" height="9" rx="4" fill="url(#${uid}_g)"/><circle cx="60" cy="30" r="4" fill="#fff"/><circle cx="34" cy="41" r="3.2" fill="${p.accent}"/><circle cx="86" cy="41" r="3.2" fill="${p.accent}"/>`,
      terror_noite: `<path d="M60 28c-16 0-27 12-27 27 0 10 5 18 12 22v8c0 3 2 5 5 5h20c3 0 5-2 5-5v-8c7-4 12-12 12-22 0-15-11-27-27-27z" fill="url(#${uid}_g)" stroke="${p.rim3}" stroke-width="2"/><ellipse cx="50" cy="56" rx="6" ry="7" fill="${p.bg2}"/><ellipse cx="70" cy="56" rx="6" ry="7" fill="${p.bg2}"/><path d="M56 69l4-6 4 6z" fill="${p.bg2}"/><path d="M50 82v6M57 82v6M64 82v6M71 82v6" stroke="${p.bg2}" stroke-width="2.5" stroke-linecap="round"/>`,
      heroi_acao: `<path d="M34 86l38-38M40 90l-10-10M86 34L48 72" stroke="url(#${uid}_g)" stroke-width="7" stroke-linecap="round"/><path d="M86 86L48 48M80 90l10-10M34 34l38 38" stroke="${p.accent}" stroke-width="5" stroke-linecap="round" opacity="0.9"/><circle cx="60" cy="60" r="7" fill="${p.bg2}" stroke="${p.accent}" stroke-width="2.5"/>`,
      mestre_tempo: `<circle cx="60" cy="62" r="26" fill="${p.bg2}" stroke="url(#${uid}_g)" stroke-width="6"/><path d="M51 28h18M60 28v8" stroke="url(#${uid}_g)" stroke-width="5" stroke-linecap="round"/><path d="M60 62V46M60 62l11 7" stroke="${p.accent}" stroke-width="4.5" stroke-linecap="round"/><circle cx="60" cy="62" r="3.5" fill="#fff"/>`,
      leitor_sagrado: `<path d="M28 42c11-4 22-4 32 2 10-6 21-6 32-2v40c-11-4-22-4-32 2-10-6-21-6-32-2z" fill="url(#${uid}_g)" stroke="${p.rim3}" stroke-width="2" stroke-linejoin="round"/><path d="M60 44v40" stroke="${p.bg2}" stroke-width="3"/><path d="M36 53c6-2 12-2 18 0M36 62c6-2 12-2 18 0M66 53c6-2 12-2 18 0M66 62c6-2 12-2 18 0" stroke="${p.bg2}" stroke-width="2.4" stroke-linecap="round" opacity="0.7"/>`,
      sessao_grupo: `<path d="M28 46h64v10a6 6 0 0 0 0 12v10H28V68a6 6 0 0 0 0-12z" fill="url(#${uid}_g)" stroke="${p.rim3}" stroke-width="2"/><line x1="48" y1="47" x2="48" y2="77" stroke="${p.bg2}" stroke-width="2.5" stroke-dasharray="4 4"/><circle cx="71" cy="57" r="5" fill="${p.bg2}"/><path d="M62 72c0-5 4-8 9-8s9 3 9 8" fill="${p.bg2}"/>`,
      anfitriao_noite: `<circle cx="44" cy="48" r="10" fill="url(#${uid}_g)"/><circle cx="76" cy="48" r="10" fill="url(#${uid}_g)"/><circle cx="60" cy="42" r="12" fill="#fff"/><path d="M28 80c0-11 7-18 16-18h32c9 0 16 7 16 18z" fill="url(#${uid}_g)" stroke="${p.rim3}" stroke-width="2"/>`,
      zapeador_24h: `<path d="M40 72a28 28 0 0 1 0-34M80 38a28 28 0 0 1 0 34M49 65a16 16 0 0 1 0-20M71 45a16 16 0 0 1 0 20" fill="none" stroke="${p.accent}" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="55" r="7" fill="#fff"/><path d="M60 62v26M48 88h24" stroke="url(#${uid}_g)" stroke-width="5" stroke-linecap="round"/>`,
      secreta_epico: `<path d="M32 34h56v9H32zM38 43v37M52 43v37M68 43v37M82 43v37M28 80h64v8H28z" fill="url(#${uid}_g)" stroke="${p.rim3}" stroke-width="2" stroke-linejoin="round"/>`,
      secreta_ecletico: `<path d="M30 40c10-6 20-6 30 0v26c0 12-10 20-15 20S30 78 30 66z" fill="url(#${uid}_g)" stroke="${p.rim3}" stroke-width="2"/><path d="M60 40c10-6 20-6 30 0v26c0 12-10 20-15 20s-15-8-15-20z" fill="${p.accent}" opacity="0.88" stroke="${p.rim3}" stroke-width="2"/><circle cx="41" cy="56" r="3" fill="${p.bg2}"/><circle cx="51" cy="56" r="3" fill="${p.bg2}"/><circle cx="69" cy="56" r="3" fill="${p.bg2}"/><circle cx="79" cy="56" r="3" fill="${p.bg2}"/>`,
      secreta_festas: `<polygon points="60,26 68,48 92,50 74,64 79,88 60,75 41,88 46,64 28,50 52,48" fill="url(#${uid}_g)" stroke="${p.rim3}" stroke-width="2" stroke-linejoin="round"/><circle cx="60" cy="59" r="6" fill="#fff"/>`
    };
    const art = glyphs[c.id] || `<polygon points="60,28 69,48 91,51 75,66 79,88 60,77 41,88 45,66 29,51 51,48" fill="url(#${uid}_g)"/>`;

    return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtmlAch(c.nome)}">
      <defs>
        <radialGradient id="${uid}_bg" cx="35%" cy="28%" r="78%">
          <stop offset="0%" stop-color="${p.bg1}"/>
          <stop offset="100%" stop-color="${p.bg2}"/>
        </radialGradient>
        <linearGradient id="${uid}_rim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${p.rim1}"/>
          <stop offset="48%" stop-color="${p.rim2}"/>
          <stop offset="100%" stop-color="${p.rim3}"/>
        </linearGradient>
        <linearGradient id="${uid}_g" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="35%" stop-color="${p.accent}"/>
          <stop offset="100%" stop-color="${p.rim2}"/>
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="57" fill="url(#${uid}_bg)" stroke="url(#${uid}_rim)" stroke-width="5"/>
      <circle cx="60" cy="60" r="49" fill="none" stroke="${p.accent}" stroke-width="1" stroke-dasharray="3 4" opacity="0.45"/>
      <circle cx="60" cy="60" r="43" fill="none" stroke="${p.glow}" stroke-width="1.2" opacity="0.22"/>
      ${art}
    </svg>`;
  }

  // Emblema misterioso para Troféus Secretos bloqueados
  function obterSvgSecretaOculta() {
    return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Troféu Secreto">
      <defs>
        <radialGradient id="dfx_sec_bg" cx="35%" cy="28%" r="78%">
          <stop offset="0%" stop-color="#3b0764"/>
          <stop offset="100%" stop-color="#0b0614"/>
        </radialGradient>
        <linearGradient id="dfx_sec_rim" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#f3e8ff"/>
          <stop offset="50%" stop-color="#a855f7"/>
          <stop offset="100%" stop-color="#3b0764"/>
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="57" fill="url(#dfx_sec_bg)" stroke="url(#dfx_sec_rim)" stroke-width="5"/>
      <circle cx="60" cy="60" r="48" fill="none" stroke="#d8b4fe" stroke-width="1.2" stroke-dasharray="4 5" opacity="0.5"/>
      <text x="60" y="79" text-anchor="middle" font-family="Montserrat, Arial, sans-serif" font-size="60" font-weight="900" fill="#e9d5ff">?</text>
    </svg>`;
  }

  function renderVisualMedalha(c, isUnlocked = true) {
    if (c.secreta && !isUnlocked) {
      return `<div class="badge-emblem-3d raridade-${c.raridade}">${obterSvgSecretaOculta()}</div>`;
    }
    if (c.imagem) {
      return `<img src="${c.imagem}" alt="${escapeHtmlAch(c.nome)}">`;
    }
    return `<div class="badge-emblem-3d raridade-${c.raridade}">${obterSvgEmblema(c)}</div>`;
  }

  function calcularNivelConquistas(totalXp) {
    let current = CONQUISTAS_NIVEIS[0];
    let next = CONQUISTAS_NIVEIS[1] || null;
    for (let i = 0; i < CONQUISTAS_NIVEIS.length; i++) {
      if (totalXp >= CONQUISTAS_NIVEIS[i].minXp) {
        current = CONQUISTAS_NIVEIS[i];
        next = CONQUISTAS_NIVEIS[i + 1] || null;
      }
    }
    if (!next) {
      return { level: current.level, nome: current.nome, percent: 100, text: `Nível máximo atingido (${totalXp} XP)` };
    }
    const span = Math.max(1, next.minXp - current.minXp);
    const done = Math.max(0, totalXp - current.minXp);
    const percent = Math.min(100, Math.round((done / span) * 100));
    const missing = Math.max(0, next.minXp - totalXp);
    return {
      level: current.level,
      nome: current.nome,
      percent,
      text: `${missing} XP para o Nível ${next.level} (${next.nome})`
    };
  }

  // Som suave e elegante sintetizado via Web Audio API (estilo PlayStation 5)
  function tocarSomConquista() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const notes = [
        { f: 523.25, t: 0.0, d: 0.25 }, // C5
        { f: 659.25, t: 0.08, d: 0.25 }, // E5
        { f: 783.99, t: 0.16, d: 0.35 }, // G5
        { f: 1046.50, t: 0.24, d: 0.70 } // C6 (brilho)
      ];

      notes.forEach(n => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(n.f, ctx.currentTime + n.t);

        gain.gain.setValueAtTime(0, ctx.currentTime + n.t);
        gain.gain.linearRampToValueAtTime(0.12, ctx.currentTime + n.t + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + n.t + n.d);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(ctx.currentTime + n.t);
        osc.stop(ctx.currentTime + n.t + n.d);
      });
    } catch (e) {
      console.warn("Áudio da conquista não pôde ser reproduzido:", e);
    }
  }

  // Fila de notificações flutuantes (impede que conquistas simultâneas se sobrescrevam)
  const achievementToastQueue = [];
  let achievementToastShowing = false;
  let achievementToastTimeout = null;

  function mostrarProximoToastConquista() {
    if (achievementToastShowing || achievementToastQueue.length === 0) return;

    const conquistaId = achievementToastQueue.shift();
    const c = CONQUISTAS_CATALOGO.find(item => item.id === conquistaId);
    if (!c) {
      mostrarProximoToastConquista();
      return;
    }

    const toast = document.getElementById('achievement-toast');
    if (!toast) return;

    achievementToastShowing = true;

    const icon = document.getElementById('achievement-toast-icon');
    const emblem = document.getElementById('achievement-toast-emblem');
    const title = document.getElementById('achievement-toast-title');
    const desc = document.getElementById('achievement-toast-desc');
    const xp = document.getElementById('achievement-toast-xp');

    if (c.imagem) {
      if (icon) { icon.src = c.imagem; icon.style.display = 'block'; }
      if (emblem) emblem.style.display = 'none';
    } else {
      if (icon) icon.style.display = 'none';
      if (emblem) { emblem.innerHTML = obterSvgEmblema(c); emblem.style.display = 'flex'; }
    }
    const toastLabel = document.getElementById('achievement-toast-label');
    if (toastLabel) {
      toastLabel.textContent = c.secreta ? '🔓 TROFÉU SECRETO REVELADO!' : 'CONQUISTA DESBLOQUEADA!';
    }
    if (title) title.textContent = c.nome;
    if (desc) desc.textContent = c.descricao;
    if (xp) xp.textContent = `+${c.xp} XP (${c.raridade.toUpperCase()})`;

    toast.classList.remove('toast-hide', 'toast-platina', 'toast-ouro', 'toast-prata', 'toast-secreta');
    toast.classList.add(`toast-${c.raridade}`);
    if (c.secreta) toast.classList.add('toast-secreta');
    toast.style.display = 'flex';

    // Reiniciar barra regressiva de tempo e disparar faíscas metálicas
    const timerBar = document.getElementById('achievement-toast-timer');
    if (timerBar) {
      timerBar.classList.remove('running');
      void timerBar.offsetWidth;
      timerBar.classList.add('running');
    }
    const sparksEl = document.getElementById('achievement-toast-sparks');
    if (sparksEl) {
      const sparkColor = c.raridade === 'platina' ? '#7dd3fc' : (c.raridade === 'prata' ? '#f3f4f6' : '#fde68a');
      let sparksHtml = '';
      for (let i = 0; i < 8; i++) {
        const left = 10 + ((i * 11) % 80);
        const tx = ((i % 2 === 0 ? 1 : -1) * (14 + (i * 5) % 24));
        const ty = -(18 + (i * 7) % 28);
        sparksHtml += `<span class="ach-spark" style="left:${left}%;bottom:10px;background:${sparkColor};color:${sparkColor};--tx:${tx}px;--ty:${ty}px;animation-delay:${i * 0.05}s;"></span>`;
      }
      sparksEl.innerHTML = sparksHtml;
    }

    tocarSomConquista();

    if (achievementToastTimeout) {
      clearTimeout(achievementToastTimeout);
    }

    achievementToastTimeout = setTimeout(() => {
      toast.classList.add('toast-hide');
      setTimeout(() => {
        toast.style.display = 'none';
        toast.classList.remove('toast-hide');
        achievementToastShowing = false;
        mostrarProximoToastConquista();
      }, 420);
    }, 5200);

    toast.onclick = () => {
      if (achievementToastTimeout) clearTimeout(achievementToastTimeout);
      toast.style.display = 'none';
      toast.classList.remove('toast-hide');
      achievementToastShowing = false;
      abrirModalConquistas();
    };
  }

  function dispararNotificacaoConquista(conquistaId) {
    if (!achievementToastQueue.includes(conquistaId)) {
      achievementToastQueue.push(conquistaId);
    }
    mostrarProximoToastConquista();
  }

  // ---------- Merge seguro de conquistas e estatísticas (Firebase + localStorage) ----------
  function getProfileIdSeguro(profileId = null) {
    return profileId || (STATE.currentProfile && STATE.currentProfile.id) || localStorage.getItem('darkflix_active_profile_id') || 'default';
  }

  function obterConquistasPerfil(profileId) {
    const pid = getProfileIdSeguro(profileId);
    const p = (STATE.allProfiles && STATE.allProfiles[pid]) || ((STATE.currentProfile && STATE.currentProfile.id === pid) ? STATE.currentProfile : {});
    let localData = {};
    try {
      localData = JSON.parse(localStorage.getItem(`darkflix_achievements_${pid}`)) || {};
    } catch (e) {}
    const cloudData = (p && p.achievements && typeof p.achievements === 'object') ? p.achievements : {};

    // União segura: nunca perde conquistas desbloqueadas offline ou em outro aparelho (preservando origemTitulo)
    const merged = { ...localData };
    Object.keys(cloudData).forEach(k => {
      if (!merged[k]) {
        merged[k] = cloudData[k];
      } else {
        const lt = merged[k].desbloqueadoEm || Infinity;
        const ct = cloudData[k].desbloqueadoEm || Infinity;
        merged[k] = {
          desbloqueadoEm: Math.min(lt, ct),
          ...(cloudData[k].origemTitulo ? { origemTitulo: cloudData[k].origemTitulo, origemTipo: cloudData[k].origemTipo || '' } : {}),
          ...(merged[k].origemTitulo ? { origemTitulo: merged[k].origemTitulo, origemTipo: merged[k].origemTipo || '' } : {})
        };
      }
    });
    return merged;
  }

  function criarStatsVazios() {
    return {
      movies: {},
      series: {},
      episodes: {},
      animes: {},
      genres: {},
      dailyGenres: {},
      books: {},
      channels: {},
      watchParties: {},
      nightSessions: 0,
      totalMinutes: 0,
      maxStreak: 0,
      strangerStreakMax: 0,
      lastUpdated: Date.now()
    };
  }

  function normalizarStats(raw) {
    const base = criarStatsVazios();
    if (!raw || typeof raw !== 'object') return base;
    return {
      movies: (raw.movies && typeof raw.movies === 'object') ? { ...raw.movies } : {},
      series: (raw.series && typeof raw.series === 'object') ? { ...raw.series } : {},
      episodes: (raw.episodes && typeof raw.episodes === 'object') ? { ...raw.episodes } : {},
      animes: (raw.animes && typeof raw.animes === 'object') ? { ...raw.animes } : {},
      genres: (raw.genres && typeof raw.genres === 'object') ? { ...raw.genres } : {},
      dailyGenres: (raw.dailyGenres && typeof raw.dailyGenres === 'object') ? { ...raw.dailyGenres } : {},
      books: (raw.books && typeof raw.books === 'object') ? { ...raw.books } : {},
      channels: (raw.channels && typeof raw.channels === 'object') ? { ...raw.channels } : {},
      watchParties: (raw.watchParties && typeof raw.watchParties === 'object') ? { ...raw.watchParties } : {},
      nightSessions: Number(raw.nightSessions) || 0,
      totalMinutes: Number(raw.totalMinutes) || 0,
      maxStreak: Number(raw.maxStreak) || 0,
      strangerStreakMax: Number(raw.strangerStreakMax) || 0,
      lastUpdated: Number(raw.lastUpdated) || Date.now()
    };
  }

  function obterStatsPerfil(profileId) {
    const pid = getProfileIdSeguro(profileId);
    const p = (STATE.allProfiles && STATE.allProfiles[pid]) || ((STATE.currentProfile && STATE.currentProfile.id === pid) ? STATE.currentProfile : {});
    let localStats = null;
    try {
      localStats = JSON.parse(localStorage.getItem(`darkflix_ach_stats_${pid}`));
    } catch (e) {}
    const a = normalizarStats(localStats);
    const b = normalizarStats(p && p.achievement_stats);
    const mergedDaily = { ...a.dailyGenres };
    Object.keys(b.dailyGenres || {}).forEach(day => {
      mergedDaily[day] = { ...(mergedDaily[day] || {}), ...(b.dailyGenres[day] || {}) };
    });
    return {
      movies: { ...a.movies, ...b.movies },
      series: { ...a.series, ...b.series },
      episodes: { ...a.episodes, ...b.episodes },
      animes: { ...a.animes, ...b.animes },
      genres: { ...a.genres, ...b.genres },
      dailyGenres: mergedDaily,
      books: { ...a.books, ...b.books },
      channels: { ...a.channels, ...b.channels },
      watchParties: { ...a.watchParties, ...b.watchParties },
      nightSessions: Math.max(a.nightSessions, b.nightSessions),
      totalMinutes: Math.max(a.totalMinutes, b.totalMinutes),
      maxStreak: Math.max(a.maxStreak, b.maxStreak),
      strangerStreakMax: Math.max(a.strangerStreakMax, b.strangerStreakMax),
      lastUpdated: Math.max(a.lastUpdated, b.lastUpdated)
    };
  }

  async function salvarStatsPerfil(stats, profileId = null) {
    const pid = getProfileIdSeguro(profileId);
    if (!pid || pid === 'default') return;
    stats.lastUpdated = Date.now();
    try {
      localStorage.setItem(`darkflix_ach_stats_${pid}`, JSON.stringify(stats));
    } catch (e) {}
    if (STATE.allProfiles && STATE.allProfiles[pid]) {
      STATE.allProfiles[pid].achievement_stats = stats;
    }
    if (STATE.currentProfile && STATE.currentProfile.id === pid) {
      STATE.currentProfile.achievement_stats = stats;
    }
    if (STATE.currentUser && pid !== 'demo') {
      try {
        await set(ref(db, `users/${STATE.currentUser.uid}/profiles/${pid}/achievement_stats`), stats);
      } catch (err) {
        console.warn("Falha ao salvar estatísticas de conquistas no Firebase:", err);
      }
    }
  }

  // ---------- Detecção Inteligente de Franquias, Gêneros, Animes e Datas ----------
  const ANIMATION_KEYWORDS_RE = /\b(dragon ball|naruto|boruto|one piece|bleach|demon slayer|kimetsu|jujutsu kaisen|attack on titan|shingeki|my hero academia|boku no hero|hunter x hunter|death note|fullmetal|pokemon|pokémon|yu-gi-oh|cavaleiros do zod|saint seiya|turma da m[oô]nica|aranhaverso|super mario|bob esponja|hora de aventura|rick and morty|simpsons|family guy|gravity falls|scooby-doo|pica-pau|ben 10|steven universe|avatar:\s*(a lenda de aang|the last airbender)|arcane|invincible|invenc[ií]vel|solo leveling|spy x family|chainsaw man|blue lock|haikyu|frieren|tokyo revengers|black clover|fairy tail|inuyasha|digimon|bakugan|beyblade|chaves animado|peppa|bluey|frozen|toy story|shrek|meu malvado favorito|minions|divertida mente|encanto|moana|kung fu panda|como treinar o seu drag[aã]o|zootopia|wall-e|procurando nemo|os incr[ií]veis|spider-verse)\b/i;
  const SAINT_SEIYA_IDS = new Set([128456, 46261, 77832, 114424, 30983, 62739]);

  async function obterMetadadosMidia(tmdbId, type) {
    if (!tmdbId || type === 'canal') return null;
    const key = `${type}_${tmdbId}`;
    if (STATE.watchMetaCache[key]) return STATE.watchMetaCache[key];
    try {
      const endpoint = type === 'movie' ? `/movie/${tmdbId}` : `/tv/${tmdbId}`;
      const data = await tmdbFetch(endpoint, { language: 'pt-BR' });
      if (data && data.success !== false && (data.id || data.title || data.name)) {
        STATE.watchMetaCache[key] = data;
        return data;
      }
    } catch (e) {}
    return null;
  }

  function detectarAnimacao(item, meta) {
    const titleLower = `${item.title || ''} ${(meta && (meta.title || meta.name || meta.original_title || meta.original_name)) || ''}`.toLowerCase();
    if (item.pageAtStart === 'animes') return true;
    if (meta && Array.isArray(meta.genres) && meta.genres.some(g => Number(g.id) === 16 || /anima[çc][ãa]o|anime/i.test(g.name || ''))) {
      return true;
    }
    if (meta && Array.isArray(meta.genre_ids) && meta.genre_ids.some(id => Number(id) === 16)) {
      return true;
    }
    return ANIMATION_KEYWORDS_RE.test(titleLower);
  }

  function extrairAnoLancamento(item, meta) {
    const dateStr = (meta && (meta.release_date || meta.first_air_date)) || item.release_date || item.first_air_date || '';
    if (!dateStr || typeof dateStr !== 'string') return null;
    const year = parseInt(dateStr.substring(0, 4), 10);
    return (year >= 1890 && year <= 2100) ? year : null;
  }

  function avaliarFranquiasEPeriodo(item, meta, stats, silent = false) {
    const watchId = Number(item.id);
    const combinedTitle = `${item.title || ''} ${(meta && (meta.title || meta.name || meta.original_title || meta.original_name)) || ''}`.toLowerCase();
    const origemTitulo = String(item.title || (meta && (meta.title || meta.name)) || '').trim();
    const origemTipo = item.type === 'movie' ? 'movie' : (item.type === 'tv' ? 'tv' : (item.type || ''));
    const opts = { silent, origemTitulo, origemTipo };

    // Stranger Things (TMDB 66732)
    if (watchId === 66732 || /\bstranger things\b/i.test(combinedTitle)) {
      desbloquearConquista('stranger_phone', null, opts);
    }
    // The Boys (TMDB 76479)
    if (watchId === 76479 || /\bthe boys\b/i.test(combinedTitle)) {
      desbloquearConquista('composto_v', null, opts);
    }
    // Breaking Bad (TMDB 1396)
    if (watchId === 1396 || /\bbreaking bad\b/i.test(combinedTitle)) {
      desbloquearConquista('heisenberg', null, opts);
    }
    // Cavaleiros do Zodíaco / Saint Seiya
    if (SAINT_SEIYA_IDS.has(watchId) || /\b(saint seiya|cavaleiros do zod[ií]aco)\b/i.test(combinedTitle)) {
      desbloquearConquista('armadura_ouro', null, opts);
    }
    // Desenhos & Animes
    if (detectarAnimacao(item, meta)) {
      desbloquearConquista('esfera_dragao', null, opts);
      if (stats) stats.animes[`${item.type || 'tv'}_${watchId}`] = Date.now();
    }
    // Lançamentos recentes (>= 2024) e clássicos (< 1980) — agora funciona para FILMES e SÉRIES!
    const relYear = extrairAnoLancamento(item, meta);
    if (relYear && relYear >= 2024) {
      desbloquearConquista('estreia_cinema', null, opts);
    } else if (relYear && relYear < 1980) {
      desbloquearConquista('tunel_tempo', null, opts);
    }
    // Gêneros TMDB (Terror 27, Ação 28 / Ação & Aventura 10759)
    const genreIds = [];
    if (meta && Array.isArray(meta.genres)) meta.genres.forEach(g => genreIds.push(Number(g.id)));
    if (meta && Array.isArray(meta.genre_ids)) meta.genre_ids.forEach(id => genreIds.push(Number(id)));
    if (stats && genreIds.length > 0) {
      stats.genres = stats.genres || {};
      stats.dailyGenres = stats.dailyGenres || {};
      const nowD = new Date();
      const dayKey = `${nowD.getFullYear()}-${String(nowD.getMonth() + 1).padStart(2, '0')}-${String(nowD.getDate()).padStart(2, '0')}`;
      stats.dailyGenres[dayKey] = stats.dailyGenres[dayKey] || {};
      genreIds.forEach(gid => {
        if (gid) {
          stats.genres[gid] = Date.now();
          if (!silent) stats.dailyGenres[dayKey][gid] = Date.now();
        }
      });
      if (!silent && Object.keys(stats.dailyGenres[dayKey]).length >= 3) {
        desbloquearConquista('secreta_ecletico', null, opts);
      }
    }
    if (genreIds.includes(27)) desbloquearConquista('terror_noite', null, opts);
    if (genreIds.includes(28) || genreIds.includes(10759)) desbloquearConquista('heroi_acao', null, opts);

    // Secreta: Fôlego de Titã (filme com 180 min / 3 horas ou mais)
    const runtimeMin = Number((meta && meta.runtime) || item.runtime || 0);
    if (item.type === 'movie' && runtimeMin >= 180) {
      desbloquearConquista('secreta_epico', null, opts);
    }

    // Secreta: Sessão Especial (Halloween 31/10, Natal 24-25/12, Ano Novo 31/12-01/01)
    if (!silent) {
      const today = new Date();
      const mm = today.getMonth() + 1;
      const dd = today.getDate();
      const isHoliday = (mm === 10 && dd === 31) || (mm === 12 && (dd === 24 || dd === 25 || dd === 31)) || (mm === 1 && dd === 1);
      if (isHoliday) {
        desbloquearConquista('secreta_festas', null, opts);
      }
    }
  }

  function avaliarMarcosPorStats(stats, silent = false, origin = null) {
    const opts = {
      silent,
      ...(origin && origin.origemTitulo ? { origemTitulo: origin.origemTitulo, origemTipo: origin.origemTipo || '' } : {})
    };
    const movieCount = Object.keys(stats.movies || {}).length;
    const seriesCount = Object.keys(stats.series || {}).length;
    const epCount = Object.keys(stats.episodes || {}).length;
    const animeCount = Object.keys(stats.animes || {}).length;
    const bookCount = Object.keys(stats.books || {}).length;
    const channelCount = Object.keys(stats.channels || {}).length;
    const wpCount = Object.keys(stats.watchParties || {}).length;
    const totalMinutes = Number(stats.totalMinutes) || 0;

    if (movieCount >= 1) desbloquearConquista('primeira_sessao', null, opts);
    if (movieCount >= 5) desbloquearConquista('cinefilo_5', null, opts);
    if (seriesCount >= 3) desbloquearConquista('viciado_series', null, opts);
    if (epCount >= 10) desbloquearConquista('mestre_episodios', null, opts);
    if (animeCount >= 3) desbloquearConquista('universo_animado', null, opts);
    if (movieCount >= 1 && seriesCount >= 1 && animeCount >= 1) desbloquearConquista('explorador_darkflix', null, opts);
    if (totalMinutes >= 60) desbloquearConquista('mestre_tempo', null, opts);
    if (bookCount >= 1) desbloquearConquista('leitor_sagrado', null, opts);
    if (wpCount >= 1) desbloquearConquista('sessao_grupo', null, opts);
    if (wpCount >= 3) desbloquearConquista('anfitriao_noite', null, opts);
    if (channelCount >= 3) desbloquearConquista('zapeador_24h', null, opts);
  }

  // Avaliação principal chamada a partir de 30s de reprodução real no player
  async function avaliarConquistasReproducao(watchItem, elapsedSeconds) {
    if (!watchItem || watchItem.type === 'canal') return;
    const profileId = getProfileIdSeguro();
    if (!profileId || profileId === 'default') return;

    const meta = watchItem.meta || STATE.watchMetaCache[`${watchItem.type}_${watchItem.id}`] || null;
    const stats = obterStatsPerfil(profileId);
    let statsChanged = false;

    // 1. Hábito noturno (02h - 05h)
    const watchOrigin = {
      origemTitulo: String(watchItem.title || (meta && (meta.title || meta.name)) || '').trim(),
      origemTipo: watchItem.type || ''
    };
    const currentHour = new Date().getHours();
    if (currentHour >= 2 && currentHour <= 5) {
      desbloquearConquista('coruja_noturna', null, watchOrigin);
      if (!watchItem._nightCounted) {
        watchItem._nightCounted = true;
        stats.nightSessions = (stats.nightSessions || 0) + 1;
        statsChanged = true;
      }
    }

    // 2. Contabilizar minutos reais assistidos
    const fullMinutes = Math.floor(elapsedSeconds / 60);
    if (fullMinutes > (watchItem.lastMinuteRecorded || 0)) {
      const diff = fullMinutes - (watchItem.lastMinuteRecorded || 0);
      watchItem.lastMinuteRecorded = fullMinutes;
      stats.totalMinutes = (stats.totalMinutes || 0) + diff;
      statsChanged = true;
    }

    // 3. Registrar item assistido & streak legítimo (apenas 1x por filme/episódio por sessão)
    const sessionKey = watchItem.type === 'tv'
      ? `tv_${watchItem.id}_s${watchItem.season || 1}_e${watchItem.episode || 1}`
      : `movie_${watchItem.id}`;

    if (!watchItem.achCredited) {
      watchItem.achCredited = true;
      const watchId = Number(watchItem.id);

      if (watchItem.type === 'movie') {
        if (!stats.movies[watchId]) stats.movies[watchId] = Date.now();
        statsChanged = true;
      } else if (watchItem.type === 'tv') {
        if (!stats.series[watchId]) stats.series[watchId] = Date.now();
        const epKey = `${watchId}_s${watchItem.season || 1}_e${watchItem.episode || 1}`;
        if (!stats.episodes[epKey]) stats.episodes[epKey] = Date.now();
        statsChanged = true;

        // Atualizar streak de maratona apenas quando o episódio foi REALMENTE assistido (>=30s)
        if (!STATE._sessionCreditedKeys[sessionKey]) {
          STATE._sessionCreditedKeys[sessionKey] = true;
          STATE.sessionConsecutiveEpisodes = (STATE.sessionConsecutiveEpisodes || 0) + 1;
          STATE.sessionSeriesStreaks[watchId] = (STATE.sessionSeriesStreaks[watchId] || 0) + 1;

          if (STATE.sessionConsecutiveEpisodes > (stats.maxStreak || 0)) {
            stats.maxStreak = STATE.sessionConsecutiveEpisodes;
          }
          if (watchId === 66732 && STATE.sessionSeriesStreaks[66732] > (stats.strangerStreakMax || 0)) {
            stats.strangerStreakMax = STATE.sessionSeriesStreaks[66732];
          }

          if (STATE.sessionConsecutiveEpisodes >= 5) {
            desbloquearConquista('maratona', null, watchOrigin);
          }
          if (watchId === 66732 && STATE.sessionSeriesStreaks[66732] >= 3) {
            desbloquearConquista('demogorgon', null, watchOrigin);
          }
        }
      }

      // Franquias, Animes/Desenhos, Lançamentos & Clássicos
      avaliarFranquiasEPeriodo(watchItem, meta, stats, false);
      statsChanged = true;
    } else if (meta && !watchItem._metaEvaluated) {
      // Se os metadados do TMDB chegaram após os primeiros 30s, reavaliar uma única vez
      watchItem._metaEvaluated = true;
      avaliarFranquiasEPeriodo(watchItem, meta, stats, false);
      statsChanged = true;
    }

    if (statsChanged) {
      await salvarStatsPerfil(stats, profileId);
      avaliarMarcosPorStats(stats, false, watchOrigin);
    }
  }

  function registrarLeituraConquista(book) {
    if (!book) return;
    const profileId = getProfileIdSeguro();
    if (!profileId || profileId === 'default') return;
    const stats = obterStatsPerfil(profileId);
    const key = String(book.id || book.title || 'book').replace(/[^a-zA-Z0-9_-]/g, '_');
    if (!stats.books[key]) {
      stats.books[key] = Date.now();
      salvarStatsPerfil(stats, profileId);
    }
    const bookOrigin = { origemTitulo: String(book.title || 'Livro / HQ').trim(), origemTipo: 'book' };
    desbloquearConquista('leitor_sagrado', null, bookOrigin);
    const titleLower = `${book.title || ''} ${book.author || ''}`.toLowerCase();
    if (/\b(saint seiya|cavaleiros do zod[ií]aco)\b/i.test(titleLower)) {
      desbloquearConquista('armadura_ouro', null, bookOrigin);
    }
  }

  function registrarCanalConquista(canalId) {
    const profileId = getProfileIdSeguro();
    if (!profileId || profileId === 'default') return;
    const stats = obterStatsPerfil(profileId);
    const key = String(canalId || 'canal').replace(/[^a-zA-Z0-9_-]/g, '_');
    if (!stats.channels[key]) {
      stats.channels[key] = Date.now();
      salvarStatsPerfil(stats, profileId);
      const canalObj = (typeof listaCanais !== 'undefined' && Array.isArray(listaCanais))
        ? listaCanais.find(c => String(c.id) === String(canalId))
        : null;
      const canalNome = canalObj ? canalObj.nome : String(canalId || 'Canal 24h');
      avaliarMarcosPorStats(stats, false, { origemTitulo: canalNome, origemTipo: 'canal' });
    }
  }

  function registrarWatchPartyConquista(roomCode) {
    const profileId = getProfileIdSeguro();
    if (!profileId || profileId === 'default') return;
    const stats = obterStatsPerfil(profileId);
    stats.watchParties = stats.watchParties || {};
    const key = String(roomCode || `room_${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '_');
    if (!stats.watchParties[key]) {
      stats.watchParties[key] = Date.now();
      salvarStatsPerfil(stats, profileId);
    }
    avaliarMarcosPorStats(stats, false, { origemTitulo: `Watch Party #${roomCode}`, origemTipo: 'party' });
  }

  // Sincronização retroativa com o histórico "Continuar Assistindo" do perfil
  async function sincronizarConquistasDoHistorico(silent = true) {
    const profileId = getProfileIdSeguro();
    if (!profileId || profileId === 'default' || !Array.isArray(STATE.inProgress) || STATE.inProgress.length === 0) return;

    const stats = obterStatsPerfil(profileId);
    let changed = false;

    for (const item of STATE.inProgress) {
      const id = Number(item.id);
      if (!id || item.media_type === 'canal') continue;
      const type = item.media_type === 'tv' ? 'tv' : 'movie';
      if (type === 'movie' && !stats.movies[id]) {
        stats.movies[id] = item.timestamp || Date.now();
        changed = true;
      } else if (type === 'tv') {
        if (!stats.series[id]) {
          stats.series[id] = item.timestamp || Date.now();
          changed = true;
        }
        const epKey = `${id}_s${item.season || 1}_e${item.episode || 1}`;
        if (!stats.episodes[epKey]) {
          stats.episodes[epKey] = item.timestamp || Date.now();
          changed = true;
        }
      }
      const pseudoItem = {
        id,
        title: item.title || item.name || '',
        type,
        release_date: item.release_date || '',
        first_air_date: item.first_air_date || ''
      };
      const beforeAnimes = Object.keys(stats.animes).length;
      avaliarFranquiasEPeriodo(pseudoItem, item, stats, silent);
      if (Object.keys(stats.animes).length !== beforeAnimes) changed = true;
    }

    if (changed) {
      await salvarStatsPerfil(stats, profileId);
    }
    avaliarMarcosPorStats(stats, silent);
  }

  // Lock para evitar chamadas concorrentes para a mesma conquista
  const _unlockInFlight = new Set();

  // Desbloquear conquista
  async function desbloquearConquista(conquistaId, profileId = null, options = {}) {
    const targetId = getProfileIdSeguro(profileId);
    if (!targetId || targetId === 'default') return;

    const c = CONQUISTAS_CATALOGO.find(item => item.id === conquistaId);
    if (!c) return;

    const lockKey = `${targetId}:${conquistaId}`;
    if (_unlockInFlight.has(lockKey)) return;

    const currentAchievements = obterConquistasPerfil(targetId);
    if (currentAchievements[conquistaId]) return;

    _unlockInFlight.add(lockKey);
    try {
      const entry = { desbloqueadoEm: Date.now() };
      if (options.origemTitulo) {
        entry.origemTitulo = String(options.origemTitulo).trim().slice(0, 120);
      }
      if (options.origemTipo) {
        entry.origemTipo = String(options.origemTipo).trim().slice(0, 24);
      }
      const updated = {
        ...currentAchievements,
        [conquistaId]: entry
      };

      localStorage.setItem(`darkflix_achievements_${targetId}`, JSON.stringify(updated));

      if (STATE.allProfiles && STATE.allProfiles[targetId]) {
        STATE.allProfiles[targetId].achievements = updated;
      }
      if (STATE.currentProfile && STATE.currentProfile.id === targetId) {
        STATE.currentProfile.achievements = updated;
      }

      if (STATE.currentUser && targetId !== 'demo') {
        try {
          const pRef = ref(db, `users/${STATE.currentUser.uid}/profiles/${targetId}/achievements`);
          await set(pRef, updated);
        } catch (err) {
          console.warn("Falha ao salvar conquista no Firebase:", err);
        }
      }

      if (!options.silent) {
        dispararNotificacaoConquista(conquistaId);
      }

      const modal = document.getElementById('achievements-modal');
      if (modal && modal.classList.contains('active')) {
        renderizarModalConquistas();
      }
    } finally {
      _unlockInFlight.delete(lockKey);
    }
  }

  // Equipar ou remover insígnia no perfil
  async function equiparInsigniaPerfil(conquistaId, profileId = null) {
    const targetId = getProfileIdSeguro(profileId);
    if (!targetId || targetId === 'default') {
      showToast("Selecione um perfil primeiro para equipar.", "info");
      return;
    }

    const c = conquistaId ? CONQUISTAS_CATALOGO.find(item => item.id === conquistaId) : null;
    if (conquistaId && !c) return;

    localStorage.setItem(`darkflix_equipped_badge_${targetId}`, conquistaId || '');

    if (STATE.allProfiles && STATE.allProfiles[targetId]) {
      STATE.allProfiles[targetId].equippedBadge = conquistaId || null;
    }
    if (STATE.currentProfile && STATE.currentProfile.id === targetId) {
      STATE.currentProfile.equippedBadge = conquistaId || null;
    }

    if (STATE.currentUser && targetId !== 'demo') {
      try {
        const badgeRef = ref(db, `users/${STATE.currentUser.uid}/profiles/${targetId}/equippedBadge`);
        await set(badgeRef, conquistaId || null);
      } catch (err) {
        console.warn("Falha ao salvar insígnia no Firebase:", err);
      }
    }

    if (conquistaId && c) {
      showToast(`Insígnia "${c.nome}" equipada no seu avatar!`, "success");
    } else {
      showToast("Insígnia removida do avatar.", "info");
    }

    updateHeaderProfileMenu();
    renderProfilesPage();
    renderizarModalConquistas();
  }

  // Abrir e Fechar Modal de Conquistas
  function abrirModalConquistas() {
    sincronizarConquistasDoHistorico(true).catch(() => {});
    renderizarModalConquistas();
    const modal = document.getElementById('achievements-modal');
    if (modal) modal.classList.add('active');
  }

  function fecharModalConquistas() {
    const modal = document.getElementById('achievements-modal');
    if (modal) modal.classList.remove('active');
  }

  function formatarDataConquista(ts) {
    if (!ts) return '';
    try {
      return new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch (e) {
      return '';
    }
  }

  // Renderizar o Modal da Sala de Conquistas
  function renderizarModalConquistas() {
    const grid = document.getElementById('achievements-grid');
    if (!grid) return;

    const profileId = getProfileIdSeguro();
    const achievements = obterConquistasPerfil(profileId);
    const stats = obterStatsPerfil(profileId);
    const activeFilter = STATE.achievementFilter || 'todas';

    // Obter insígnia equipada
    let equippedId = '';
    if (STATE.currentProfile && STATE.currentProfile.equippedBadge) {
      equippedId = STATE.currentProfile.equippedBadge;
    } else if (profileId && profileId !== 'default') {
      equippedId = localStorage.getItem(`darkflix_equipped_badge_${profileId}`) || '';
    }

    let unlockedCount = 0;
    let totalXp = 0;
    const tierTotals = { platina: 0, ouro: 0, prata: 0 };
    const tierUnlocked = { platina: 0, ouro: 0, prata: 0 };
    CONQUISTAS_CATALOGO.forEach(c => {
      if (tierTotals[c.raridade] !== undefined) tierTotals[c.raridade]++;
      if (achievements[c.id]) {
        unlockedCount++;
        totalXp += c.xp;
        if (tierUnlocked[c.raridade] !== undefined) tierUnlocked[c.raridade]++;
      }
    });

    // Atualizar mini-contadores de Platina / Ouro / Prata
    const platEl = document.getElementById('ach-count-platina');
    const ouroEl = document.getElementById('ach-count-ouro');
    const prataEl = document.getElementById('ach-count-prata');
    if (platEl) platEl.textContent = `💎 Platina: ${tierUnlocked.platina} / ${tierTotals.platina}`;
    if (ouroEl) ouroEl.textContent = `🥇 Ouro: ${tierUnlocked.ouro} / ${tierTotals.ouro}`;
    if (prataEl) prataEl.textContent = `🥈 Prata: ${tierUnlocked.prata} / ${tierTotals.prata}`;

    // Destaque dinâmico: próxima relíquia mais perto de desbloquear (ignora troféus secretos para não dar spoiler!)
    const spotlightEl = document.getElementById('achievements-next-spotlight');
    if (spotlightEl) {
      let bestNext = null;
      let bestPct = -1;
      CONQUISTAS_CATALOGO.forEach(c => {
        if (achievements[c.id] || c.secreta) return;
        if (c.metaProgresso) {
          const cur = Math.min(c.metaProgresso.target, Math.max(0, c.metaProgresso.get(stats) || 0));
          const pct = cur / c.metaProgresso.target;
          if (pct > bestPct) { bestPct = pct; bestNext = { c, cur, target: c.metaProgresso.target, label: c.metaProgresso.label }; }
        }
      });
      if (!bestNext) {
        const firstLocked = CONQUISTAS_CATALOGO.find(c => !achievements[c.id] && !c.secreta);
        if (firstLocked) bestNext = { c: firstLocked, cur: 0, target: 1, label: 'objetivo' };
      }
      if (bestNext) {
        const spThumb = document.getElementById('spotlight-badge-thumb');
        const spTitle = document.getElementById('spotlight-title');
        const spLabel = document.getElementById('spotlight-progress-label');
        const spFill = document.getElementById('spotlight-fill');
        const spHint = document.getElementById('spotlight-hint');
        if (spThumb) spThumb.innerHTML = bestNext.c.imagem ? `<img src="${bestNext.c.imagem}" alt="${escapeHtmlAch(bestNext.c.nome)}">` : obterSvgEmblema(bestNext.c);
        if (spTitle) spTitle.textContent = bestNext.c.nome;
        if (spLabel) spLabel.textContent = `${bestNext.cur} / ${bestNext.target} ${bestNext.label}`;
        if (spFill) spFill.style.width = `${Math.round((bestNext.cur / bestNext.target) * 100)}%`;
        if (spHint) spHint.textContent = bestNext.c.dica;
        spotlightEl.onclick = () => window.abrirDetalheConquista(bestNext.c.id);
        spotlightEl.style.display = 'flex';
      } else {
        spotlightEl.style.display = 'none';
      }
    }

    // Atualizar contadores, nível e resumo de consumo
    const countEl = document.getElementById('achievements-unlocked-count');
    if (countEl) countEl.textContent = `${unlockedCount} / ${CONQUISTAS_CATALOGO.length}`;

    const xpEl = document.getElementById('achievements-xp-total');
    if (xpEl) xpEl.textContent = `${totalXp} XP`;

    const levelInfo = calcularNivelConquistas(totalXp);
    const levelLabel = document.getElementById('achievements-level-label');
    const rankName = document.getElementById('achievements-rank-name');
    const levelText = document.getElementById('achievements-level-progress-text');
    const levelFill = document.getElementById('achievements-level-fill');
    const statsSummary = document.getElementById('achievements-watch-stats-summary');

    if (levelLabel) levelLabel.textContent = `Nv. ${levelInfo.level}`;
    if (rankName) rankName.textContent = levelInfo.nome;
    if (levelText) levelText.textContent = levelInfo.text;
    if (levelFill) levelFill.style.width = `${levelInfo.percent}%`;

    if (statsSummary) {
      const mCnt = Object.keys(stats.movies || {}).length;
      const sCnt = Object.keys(stats.series || {}).length;
      const eCnt = Object.keys(stats.episodes || {}).length;
      const aCnt = Object.keys(stats.animes || {}).length;
      const minCnt = stats.totalMinutes || 0;
      const minTxt = minCnt > 0 ? ` • ⏱ ${minCnt} min` : '';
      statsSummary.textContent = `🎬 ${mCnt} Filme${mCnt === 1 ? '' : 's'} • 📺 ${sCnt} Série${sCnt === 1 ? '' : 's'} • ▶️ ${eCnt} Ep. • ⚡ ${aCnt} Anime${aCnt === 1 ? '' : 's'}${minTxt}`;
    }

    // Atualizar estado visual das abas de filtro
    document.querySelectorAll('#achievements-filter-bar .ach-filter-pill').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.filter === activeFilter);
    });

    // Aba Ranking entre os perfis da conta
    if (activeFilter === 'ranking') {
      grid.innerHTML = renderizarRankingPerfisHtml(profileId);
      const spEl = document.getElementById('achievements-next-spotlight');
      if (spEl) spEl.style.display = 'none';
      return;
    }

    // Filtrar conquistas
    const filteredList = CONQUISTAS_CATALOGO.filter(c => {
      const isUnlocked = !!achievements[c.id];
      if (activeFilter === 'desbloqueadas') return isUnlocked;
      if (activeFilter === 'bloqueadas') return !isUnlocked;
      if (activeFilter === 'secretas') return !!c.secreta;
      if (activeFilter === 'filmes' || activeFilter === 'series' || activeFilter === 'animacao' || activeFilter === 'habitos') {
        return c.grupo === activeFilter;
      }
      return true;
    });

    // Renderizar cards
    let cardsHtml = '';
    if (filteredList.length === 0) {
      cardsHtml = `<div class="achievement-empty-state">Nenhuma conquista encontrada neste filtro ainda. Continue assistindo para desbloquear mais relíquias!</div>`;
    } else {
      filteredList.forEach(c => {
        const unlockData = achievements[c.id];
        const isUnlocked = !!unlockData;
        const isEquipped = equippedId === c.id;
        const isHiddenSecret = !!c.secreta && !isUnlocked;
        const unlockedDateStr = isUnlocked ? formatarDataConquista(unlockData.desbloqueadoEm) : '';

        let progressHtml = '';
        if (!isUnlocked && !isHiddenSecret && c.metaProgresso) {
          const curVal = Math.min(c.metaProgresso.target, Math.max(0, c.metaProgresso.get(stats) || 0));
          const pct = Math.min(100, Math.round((curVal / c.metaProgresso.target) * 100));
          progressHtml = `
            <div class="achievement-progress-wrap">
              <div class="achievement-progress-meta">
                <span>Progresso</span>
                <span>${curVal} / ${c.metaProgresso.target} ${c.metaProgresso.label}</span>
              </div>
              <div class="achievement-progress-track">
                <div class="achievement-progress-fill" style="width: ${pct}%;"></div>
              </div>
            </div>
          `;
        }

        const badgeVisualHtml = renderVisualMedalha(c, isUnlocked);
        const displayName = isHiddenSecret ? 'Troféu Secreto' : c.nome;
        const displayDesc = isHiddenSecret ? 'Esta relíquia está oculta. Continue explorando a DarkFlix para revelá-la!' : c.descricao;
        const displayCat = c.secreta ? (isUnlocked ? '🔓 Secreta' : '🔮 Secreta') : c.categoria;
        const displayHint = isHiddenSecret ? '??? (Descubra assistindo à DarkFlix)' : c.dica;
        const extraSecretClass = c.secreta ? (isUnlocked ? ' secreta-revelada' : ' secreta-oculta') : '';

        cardsHtml += `
          <div class="achievement-card ${isUnlocked ? 'unlocked' : 'locked'} raridade-${c.raridade}${extraSecretClass}" onclick="window.abrirDetalheConquista('${c.id}')">
            <span class="achievement-category-tag">${escapeHtmlAch(displayCat)}</span>
            <span class="achievement-rarity ${c.raridade}">${c.raridade}</span>
            <div class="badge-visual">
              ${badgeVisualHtml}
            </div>
            <h4 class="achievement-name">${escapeHtmlAch(displayName)}</h4>
            <p class="achievement-description">${escapeHtmlAch(displayDesc)}</p>
            ${isUnlocked && unlockData.origemTitulo ? `
              <div class="ach-origin-chip">
                <small>${unlockData.origemTipo === 'book' ? '📖 Desbloqueada lendo' : (unlockData.origemTipo === 'party' ? '🎟️ Desbloqueada em' : (unlockData.origemTipo === 'canal' ? '📡 Desbloqueada em' : '🎬 Desbloqueada assistindo'))}</small>
                <strong title="${escapeHtmlAch(unlockData.origemTitulo)}">${escapeHtmlAch(unlockData.origemTitulo)}</strong>
                <span>${unlockedDateStr ? `${unlockedDateStr} • ` : ''}+${c.xp} XP</span>
              </div>
            ` : (isUnlocked && unlockedDateStr ? `<div class="achievement-unlocked-date">✓ Desbloqueada em ${unlockedDateStr} • +${c.xp} XP</div>` : '')}
            ${progressHtml}
            ${isUnlocked ? `
              <button type="button" class="btn-equip-badge ${isEquipped ? 'equipped' : ''}" onclick="event.stopPropagation(); window.equiparBadgeClick('${c.id}')">
                ${isEquipped ? '✓ Equipado no Avatar' : '⭐ Equipar no Avatar'}
              </button>
            ` : `
              <div class="achievement-hint">
                <strong>${isHiddenSecret ? 'Misteriosa:' : 'Como desbloquear:'}</strong> ${escapeHtmlAch(displayHint)}
              </div>
            `}
            <div class="ach-card-hint-cta">${isHiddenSecret ? 'Conquista secreta oculta' : `Clique para ver detalhes${isUnlocked ? ' e compartilhar' : ''}`}</div>
          </div>
        `;
      });
    }

    grid.innerHTML = cardsHtml;

    // Atualizar banner de insígnia equipada
    const bannerTitle = document.getElementById('equipped-badge-title');
    const bannerDesc = document.getElementById('equipped-badge-desc');
    const bannerImg = document.getElementById('equipped-badge-img');
    const bannerEmblem = document.getElementById('equipped-badge-emblem');
    const bannerWrap = document.getElementById('equipped-badge-img-wrap');
    const unequipBtn = document.getElementById('btn-unequip-badge');

    const equippedObj = CONQUISTAS_CATALOGO.find(c => c.id === equippedId);
    if (equippedObj && bannerTitle && bannerDesc) {
      bannerTitle.textContent = `✨ ${equippedObj.nome}`;
      bannerDesc.textContent = `"${equippedObj.descricao}" (Exibida no seu perfil • +${equippedObj.xp} XP)`;
      if (bannerWrap) bannerWrap.style.display = 'block';
      if (equippedObj.imagem) {
        if (bannerImg) { bannerImg.src = equippedObj.imagem; bannerImg.style.display = 'block'; }
        if (bannerEmblem) bannerEmblem.style.display = 'none';
      } else {
        if (bannerImg) bannerImg.style.display = 'none';
        if (bannerEmblem) { bannerEmblem.innerHTML = obterSvgEmblema(equippedObj); bannerEmblem.style.display = 'flex'; }
      }
      if (unequipBtn) unequipBtn.style.display = 'inline-flex';
    } else if (bannerTitle && bannerDesc) {
      bannerTitle.textContent = "Nenhuma insígnia equipada";
      bannerDesc.textContent = "Escolha uma insígnia desbloqueada abaixo e clique em 'Equipar no Avatar' para exibi-la!";
      if (bannerWrap) bannerWrap.style.display = 'none';
      if (unequipBtn) unequipBtn.style.display = 'none';
    }
  }

  // ---------- Inspector de Detalhes & Gerador de Card Compartilhável (PNG) ----------
  function fecharDetalheConquista() {
    const ov = document.getElementById('achievement-detail-overlay');
    if (ov) ov.style.display = 'none';
  }

  function abrirDetalheConquista(conquistaId) {
    const c = CONQUISTAS_CATALOGO.find(item => item.id === conquistaId);
    const ov = document.getElementById('achievement-detail-overlay');
    if (!c || !ov) return;

    const profileId = getProfileIdSeguro();
    const achievements = obterConquistasPerfil(profileId);
    const stats = obterStatsPerfil(profileId);
    const unlockData = achievements[c.id];
    const isUnlocked = !!unlockData;
    const equippedId = (STATE.currentProfile && STATE.currentProfile.equippedBadge) || localStorage.getItem(`darkflix_equipped_badge_${profileId}`) || '';
    const isEquipped = equippedId === c.id;

    const aura = document.getElementById('ach-detail-aura');
    const medal = document.getElementById('ach-detail-medal');
    const cat = document.getElementById('ach-detail-category');
    const rar = document.getElementById('ach-detail-rarity');
    const xp = document.getElementById('ach-detail-xp');
    const title = document.getElementById('ach-detail-title');
    const desc = document.getElementById('ach-detail-desc');
    const status = document.getElementById('ach-detail-status');
    const equipBtn = document.getElementById('ach-detail-equip-btn');
    const shareBtn = document.getElementById('ach-detail-share-btn');

    const isHiddenSecret = !!c.secreta && !isUnlocked;

    if (aura) aura.className = `ach-detail-aura ${isHiddenSecret ? 'secreta' : c.raridade}`;
    if (medal) {
      medal.className = `ach-detail-medal ${c.raridade}${isUnlocked ? '' : ' locked'}${isHiddenSecret ? ' secreta-oculta' : ''}`;
      medal.innerHTML = isHiddenSecret
        ? obterSvgSecretaOculta()
        : (c.imagem ? `<img src="${c.imagem}" alt="${escapeHtmlAch(c.nome)}">` : obterSvgEmblema(c));
    }
    if (cat) cat.textContent = c.secreta ? (isUnlocked ? '🔓 Secreta' : '🔮 Secreta') : c.categoria;
    if (rar) { rar.className = `achievement-rarity ${c.raridade}`; rar.textContent = c.raridade; }
    if (xp) xp.textContent = `+${c.xp} XP`;
    if (title) title.textContent = isHiddenSecret ? 'Troféu Secreto' : c.nome;
    if (desc) desc.textContent = isHiddenSecret ? 'Esta conquista está oculta! Continue assistindo e explorando a DarkFlix para revelá-la.' : c.descricao;

    if (status) {
      if (isUnlocked) {
        const originLabel = unlockData.origemTipo === 'book'
          ? '📖 Desbloqueada lendo'
          : (unlockData.origemTipo === 'party'
            ? '🎟️ Desbloqueada em'
            : (unlockData.origemTipo === 'canal' ? '📡 Desbloqueada em' : '🎬 Desbloqueada assistindo'));
        status.innerHTML = unlockData.origemTitulo
          ? `<div class="ach-origin-chip centered">
              <small>${originLabel}</small>
              <strong>“${escapeHtmlAch(unlockData.origemTitulo)}”</strong>
              <span>${formatarDataConquista(unlockData.desbloqueadoEm)}${STATE.currentProfile ? ` • Perfil: ${escapeHtmlAch(STATE.currentProfile.name)}` : ''}</span>
            </div>`
          : `<div class="achievement-unlocked-date" style="margin:0;font-size:0.78rem;">✓ Desbloqueada em ${formatarDataConquista(unlockData.desbloqueadoEm)}</div>`;
      } else if (isHiddenSecret) {
        status.innerHTML = `<div class="achievement-hint" style="color:#d8b4fe;border-color:rgba(168,85,247,0.4);background:rgba(168,85,247,0.1);"><strong>Misteriosa:</strong> ??? (Revele descobrindo como desbloquear)</div>`;
      } else if (c.metaProgresso) {
        const cur = Math.min(c.metaProgresso.target, Math.max(0, c.metaProgresso.get(stats) || 0));
        const pct = Math.min(100, Math.round((cur / c.metaProgresso.target) * 100));
        status.innerHTML = `
          <div class="achievement-progress-wrap" style="margin:0;">
            <div class="achievement-progress-meta"><span>Progresso</span><span>${cur} / ${c.metaProgresso.target} ${c.metaProgresso.label}</span></div>
            <div class="achievement-progress-track"><div class="achievement-progress-fill" style="width:${pct}%;"></div></div>
          </div>
          <div class="achievement-hint" style="margin-top:10px;"><strong>Dica:</strong> ${escapeHtmlAch(c.dica)}</div>`;
      } else {
        status.innerHTML = `<div class="achievement-hint"><strong>Como desbloquear:</strong> ${escapeHtmlAch(c.dica)}</div>`;
      }
    }

    if (equipBtn) {
      if (isUnlocked) {
        equipBtn.style.display = 'flex';
        equipBtn.className = `btn-equip-badge ${isEquipped ? 'equipped' : ''}`;
        equipBtn.textContent = isEquipped ? '✓ Equipado no Avatar' : '⭐ Equipar no Avatar';
        equipBtn.onclick = () => { equiparInsigniaPerfil(c.id); abrirDetalheConquista(c.id); };
      } else {
        equipBtn.style.display = 'none';
      }
    }

    const shareRow = document.getElementById('ach-share-buttons-row');
    const shareStoryBtn = document.getElementById('ach-detail-share-story-btn');
    if (shareRow) {
      shareRow.style.display = isUnlocked ? 'flex' : 'none';
    }
    if (shareBtn && isUnlocked) {
      shareBtn.onclick = () => compartilharConquista(c.id, 'landscape');
    }
    if (shareStoryBtn && isUnlocked) {
      shareStoryBtn.onclick = () => compartilharConquista(c.id, 'story');
    }

    ov.style.display = 'flex';
  }

  // ---------- Ranking entre os Perfis da Conta ----------
  function renderizarRankingPerfisHtml(activeProfileId) {
    const profilesObj = (STATE.allProfiles && Object.keys(STATE.allProfiles).length > 0)
      ? STATE.allProfiles
      : (STATE.currentProfile ? { [STATE.currentProfile.id]: STATE.currentProfile } : {});
    const ids = Object.keys(profilesObj);
    if (ids.length === 0) {
      return `<div class="achievement-empty-state">Crie ou selecione um perfil para visualizar o ranking da conta.</div>`;
    }

    const ranking = ids.map(id => {
      const p = profilesObj[id] || {};
      const ach = obterConquistasPerfil(id);
      let xp = 0, total = 0, platinas = 0, ouros = 0, lastEntry = null, lastAch = null;
      CONQUISTAS_CATALOGO.forEach(c => {
        if (ach[c.id]) {
          total++;
          xp += c.xp;
          if (c.raridade === 'platina') platinas++;
          if (c.raridade === 'ouro') ouros++;
          const ts = ach[c.id].desbloqueadoEm || 0;
          if (!lastEntry || ts >= (lastEntry.desbloqueadoEm || 0)) {
            lastEntry = ach[c.id];
            lastAch = c;
          }
        }
      });
      const lvl = calcularNivelConquistas(xp);
      const avatarUrl = p.avatar || (typeof PRESET_AVATARS !== 'undefined' && PRESET_AVATARS[0] ? PRESET_AVATARS[0].url : 'assets/favicon1.jpg');
      const lastLabel = lastEntry && lastEntry.origemTitulo
        ? `Última: “${lastEntry.origemTitulo}”`
        : (lastAch ? `Última: ${lastAch.nome}` : 'Nenhuma conquista ainda');
      return { id, name: p.name || 'Perfil', avatar: avatarUrl, xp, total, platinas, ouros, lvl, lastLabel };
    }).sort((a, b) => (b.xp - a.xp) || (b.platinas - a.platinas) || (b.total - a.total));

    const crowns = ['👑', '🥈', '🥉'];
    const top3 = ranking.slice(0, 3);
    const rest = ranking.slice(3);

    const podiumHtml = top3.map((r, idx) => {
      const pos = idx + 1;
      const isCur = r.id === activeProfileId;
      return `
        <div class="ach-podium-card pos-${pos}${isCur ? ' is-current' : ''}">
          <div class="ach-podium-crown">${crowns[idx]}</div>
          <div class="ach-podium-avatar"><img src="${escapeHtmlAch(r.avatar)}" alt="${escapeHtmlAch(r.name)}"></div>
          <h4 class="ach-podium-name">${escapeHtmlAch(r.name)}${isCur ? ' •' : ''}</h4>
          <div class="ach-podium-rank">Nv. ${r.lvl.level} • ${escapeHtmlAch(r.lvl.nome)}</div>
          <div class="ach-podium-xp">${r.xp} XP</div>
          <div class="ach-podium-stats"><span>💎 ${r.platinas}</span><span>🥇 ${r.ouros}</span><span>🏆 ${r.total}/${CONQUISTAS_CATALOGO.length}</span></div>
          <div class="ach-podium-last" title="${escapeHtmlAch(r.lastLabel)}">${escapeHtmlAch(r.lastLabel)}</div>
        </div>
      `;
    }).join('');

    const restHtml = rest.map((r, idx) => {
      const pos = idx + 4;
      const isCur = r.id === activeProfileId;
      return `
        <div class="ach-ranking-row${isCur ? ' is-current' : ''}">
          <div class="ach-ranking-pos">${pos}º</div>
          <div class="ach-ranking-row-avatar"><img src="${escapeHtmlAch(r.avatar)}" alt="${escapeHtmlAch(r.name)}"></div>
          <div class="ach-ranking-row-info">
            <strong>${escapeHtmlAch(r.name)}</strong>
            <span>Nv. ${r.lvl.level} • ${escapeHtmlAch(r.lvl.nome)} • ${escapeHtmlAch(r.lastLabel)}</span>
          </div>
          <div class="ach-ranking-row-xp">${r.xp} XP<small>${r.total}/${CONQUISTAS_CATALOGO.length} troféus</small></div>
        </div>
      `;
    }).join('');

    const singleTip = ranking.length === 1
      ? `<div class="ach-ranking-footer-note">Crie mais perfis na tela <strong>“Quem está assistindo?”</strong> para disputar o pódio com família e amigos!</div>`
      : `<div class="ach-ranking-footer-note">Desempate automático: <strong>1º XP Total</strong> → <strong>2º Platinas</strong> → <strong>3º Troféus desbloqueados</strong>.</div>`;

    return `
      <div class="ach-ranking-wrap">
        <div class="ach-ranking-podium">${podiumHtml}</div>
        ${restHtml ? `<div class="ach-ranking-list">${restHtml}</div>` : ''}
        ${singleTip}
      </div>
    `;
  }

  async function gerarCardConquistaCanvas(conquistaId, formato = 'landscape') {
    const c = CONQUISTAS_CATALOGO.find(item => item.id === conquistaId);
    if (!c) return null;
    const profileId = getProfileIdSeguro();
    const achievements = obterConquistasPerfil(profileId);
    const unlockData = achievements[c.id];
    const totalXp = CONQUISTAS_CATALOGO.reduce((sum, item) => sum + (achievements[item.id] ? item.xp : 0), 0);
    const lvl = calcularNivelConquistas(totalXp);
    const playerName = (STATE.currentProfile && STATE.currentProfile.name) || 'Espectador';
    const playerAvatar = (STATE.currentProfile && STATE.currentProfile.avatar) || '';
    const dateLabel = unlockData ? formatarDataConquista(unlockData.desbloqueadoEm) : formatarDataConquista(Date.now());
    const origemTitulo = (unlockData && unlockData.origemTitulo) ? unlockData.origemTitulo : '';
    const accent = c.raridade === 'platina' ? '#38bdf8' : (c.raridade === 'prata' ? '#d1d5db' : '#fbbf24');

    const loadImg = (src) => new Promise((resolve) => {
      if (!src) return resolve(null);
      const im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = () => resolve(im);
      im.onerror = () => resolve(null);
      im.src = src;
    });

    const medalSrc = c.imagem
      ? c.imagem
      : `data:image/svg+xml;charset=utf-8,${encodeURIComponent(obterSvgEmblema(c))}`;
    const medalImg = await loadImg(medalSrc);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (formato === 'story') {
      // ---------- CARD VERTICAL 9:16 (1080 × 1920) PARA STORIES / STATUS ----------
      canvas.width = 1080;
      canvas.height = 1920;
      const bgGrad = ctx.createRadialGradient(540, 680, 60, 540, 960, 1250);
      bgGrad.addColorStop(0, c.raridade === 'platina' ? '#0f2842' : (c.raridade === 'prata' ? '#242934' : '#3d270a'));
      bgGrad.addColorStop(0.5, '#0d1018');
      bgGrad.addColorStop(1, '#04050a');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 1080, 1920);

      // Moldura elegante
      ctx.strokeStyle = accent;
      ctx.lineWidth = 6;
      ctx.strokeRect(42, 42, 996, 1836);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.strokeRect(62, 62, 956, 1796);

      // Topo DARKFLIX
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e50914';
      ctx.font = '900 96px Arial, sans-serif';
      ctx.fillText('DARKFLIX', 540, 210);
      ctx.fillStyle = 'rgba(255,255,255,0.6)';
      ctx.font = '700 28px Arial, sans-serif';
      ctx.fillText(c.secreta ? 'TROFÉU SECRETO REVELADO' : 'CONQUISTA DESBLOQUEADA', 540, 266);

      // Medalha central com glow
      const cx = 540, cy = 660, r = 240;
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
      ctx.fillStyle = accent; ctx.shadowColor = accent; ctx.shadowBlur = 55; ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
      if (medalImg) ctx.drawImage(medalImg, cx - r, cy - r, r * 2, r * 2);
      else { ctx.fillStyle = '#111827'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2); }
      ctx.restore();

      // Badge de raridade
      ctx.fillStyle = accent;
      ctx.font = '800 32px Arial, sans-serif';
      ctx.fillText(`${c.raridade.toUpperCase()}  •  +${c.xp} XP`, 540, 1005);

      // Título
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 64px Arial, sans-serif';
      ctx.fillText(c.nome, 540, 1105, 880);

      // Descrição quebrada em linhas
      ctx.fillStyle = '#cbd5e1';
      ctx.font = '400 34px Arial, sans-serif';
      const words = c.descricao.split(' ');
      let line = '', y = 1190;
      for (const w of words) {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > 820 && line) { ctx.fillText(line, 540, y); line = w; y += 46; }
        else line = test;
      }
      if (line) ctx.fillText(line, 540, y);

      // Caixa de memória ("DESBLOQUEADA ASSISTINDO")
      if (origemTitulo) {
        const boxY = Math.max(y + 70, 1340);
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 8]);
        ctx.fillRect(140, boxY, 800, 136);
        ctx.strokeRect(140, boxY, 800, 136);
        ctx.restore();
        ctx.fillStyle = accent;
        ctx.font = '800 22px Arial, sans-serif';
        ctx.fillText(unlockData && unlockData.origemTipo === 'book' ? 'DESBLOQUEADA LENDO' : 'DESBLOQUEADA ASSISTINDO', 540, boxY + 48);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 34px Arial, sans-serif';
        ctx.fillText(origemTitulo, 540, boxY + 100, 740);
      }

      // Rodapé com avatar, perfil, nível e data
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(120, 1650); ctx.lineTo(960, 1650); ctx.stroke();

      const avImg = await loadImg(playerAvatar);
      if (avImg) {
        ctx.save();
        ctx.beginPath(); ctx.arc(185, 1740, 52, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
        ctx.drawImage(avImg, 133, 1688, 104, 104);
        ctx.restore();
        ctx.strokeStyle = accent; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(185, 1740, 52, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 38px Arial, sans-serif';
      ctx.fillText(playerName, avImg ? 265 : 130, 1732);
      ctx.fillStyle = accent;
      ctx.font = '700 28px Arial, sans-serif';
      ctx.fillText(`Nível ${lvl.level} • ${lvl.nome} • ${totalXp} XP`, avImg ? 265 : 130, 1776);

      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.font = '600 26px Arial, sans-serif';
      ctx.fillText(dateLabel, 955, 1754);
      ctx.textAlign = 'left';
      return canvas;
    }

    // ---------- CARD HORIZONTAL 16:9 (1080 × 560) ----------
    canvas.width = 1080;
    canvas.height = 560;
    const bgGrad = ctx.createRadialGradient(280, 260, 40, 540, 280, 760);
    bgGrad.addColorStop(0, c.raridade === 'platina' ? '#0f2842' : (c.raridade === 'prata' ? '#242934' : '#3a250a'));
    bgGrad.addColorStop(0.55, '#0d1018');
    bgGrad.addColorStop(1, '#05060a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1080, 560);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 26, 1028, 508);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(38, 38, 1004, 484);

    const cx = 240, cy = 280, r = 132;
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
    ctx.fillStyle = accent; ctx.shadowColor = accent; ctx.shadowBlur = 35; ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
    if (medalImg) ctx.drawImage(medalImg, cx - r, cy - r, r * 2, r * 2);
    else { ctx.fillStyle = '#111827'; ctx.fillRect(cx - r, cy - r, r * 2, r * 2); }
    ctx.restore();

    ctx.fillStyle = '#e50914';
    ctx.font = '900 32px Arial, sans-serif';
    ctx.fillText('DARKFLIX', 430, 104);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = '700 16px Arial, sans-serif';
    ctx.fillText(c.secreta ? 'TROFÉU SECRETO REVELADO' : 'CONQUISTA DESBLOQUEADA', 430, 140);

    ctx.fillStyle = accent;
    ctx.font = '800 18px Arial, sans-serif';
    ctx.fillText(`${c.raridade.toUpperCase()}  •  +${c.xp} XP  •  ${c.categoria.toUpperCase()}`, 430, 190);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 44px Arial, sans-serif';
    ctx.fillText(c.nome, 430, 250, 580);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '400 22px Arial, sans-serif';
    const words = c.descricao.split(' ');
    let line = '', y = 296;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 560 && line) { ctx.fillText(line, 430, y); line = w; y += 28; }
      else line = test;
    }
    if (line) ctx.fillText(line, 430, y);

    if (origemTitulo) {
      ctx.fillStyle = accent;
      ctx.font = '700 16px Arial, sans-serif';
      ctx.fillText(`Liberada com: ${origemTitulo}`, 430, Math.min(394, y + 36), 570);
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath(); ctx.moveTo(430, 415); ctx.lineTo(1000, 415); ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 22px Arial, sans-serif';
    ctx.fillText(playerName, 430, 456);
    ctx.fillStyle = accent;
    ctx.font = '700 18px Arial, sans-serif';
    ctx.fillText(`Nível ${lvl.level} • ${lvl.nome} • ${totalXp} XP`, 430, 488);

    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = '600 17px Arial, sans-serif';
    ctx.fillText(dateLabel, 905, 488);
    return canvas;
  }

  async function compartilharConquista(conquistaId, formato = 'landscape') {
    const c = CONQUISTAS_CATALOGO.find(item => item.id === conquistaId);
    if (!c) return;
    const canvas = await gerarCardConquistaCanvas(conquistaId, formato);
    if (!canvas) return;

    canvas.toBlob(async (blob) => {
      if (!blob) return;
      const suffix = formato === 'story' ? '-stories' : '';
      const filename = `darkflix-conquista-${c.id}${suffix}.png`;
      try {
        const file = new File([blob], filename, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({ title: `DarkFlix — ${c.nome}`, text: `Desbloqueei "${c.nome}" na DarkFlix! (+${c.xp} XP)`, files: [file] });
          return;
        }
      } catch (err) {}
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showToast(formato === 'story' ? 'Card Stories 9:16 salvo em PNG! Pronto para postar.' : 'Card da conquista salvo em PNG! Compartilhe com seus amigos.', 'success');
    }, 'image/png');
  }

  window.abrirDetalheConquista = abrirDetalheConquista;
  window.fecharDetalheConquista = fecharDetalheConquista;
  window.compartilharConquista = compartilharConquista;
  window.gerarCardConquistaCanvas = gerarCardConquistaCanvas;

  // Helper global para click nos botões de equipar
  window.equiparBadgeClick = (id) => {
    equiparInsigniaPerfil(id);
  };

  // Funções para teste interativo
  let devTestIndex = 0;
  window.testarConquista = (id = null) => {
    const targetId = id || CONQUISTAS_CATALOGO[devTestIndex % CONQUISTAS_CATALOGO.length].id;
    devTestIndex++;
    dispararNotificacaoConquista(targetId);
  };

  window.desbloquearTodasConquistas = async () => {
    const targetId = getProfileIdSeguro() !== 'default' ? getProfileIdSeguro() : 'demo';
    const all = {};
    CONQUISTAS_CATALOGO.forEach(c => {
      all[c.id] = { desbloqueadoEm: Date.now() };
    });

    localStorage.setItem(`darkflix_achievements_${targetId}`, JSON.stringify(all));
    if (STATE.allProfiles && STATE.allProfiles[targetId]) {
      STATE.allProfiles[targetId].achievements = all;
    }
    if (STATE.currentProfile && STATE.currentProfile.id === targetId) {
      STATE.currentProfile.achievements = all;
    }
    if (STATE.currentUser && targetId !== 'demo') {
      try {
        await set(ref(db, `users/${STATE.currentUser.uid}/profiles/${targetId}/achievements`), all);
      } catch (e) {}
    }

    renderizarModalConquistas();
    showToast(`✨ Todas as ${CONQUISTAS_CATALOGO.length} insígnias foram desbloqueadas para teste!`, "success");
    dispararNotificacaoConquista('stranger_phone');
  };

  window.resetarConquistas = async () => {
    const targetId = getProfileIdSeguro() !== 'default' ? getProfileIdSeguro() : 'demo';
    localStorage.removeItem(`darkflix_achievements_${targetId}`);
    localStorage.removeItem(`darkflix_equipped_badge_${targetId}`);
    localStorage.removeItem(`darkflix_ach_stats_${targetId}`);
    STATE.sessionConsecutiveEpisodes = 0;
    STATE.sessionSeriesStreaks = {};
    STATE._sessionCreditedKeys = {};
    if (STATE.allProfiles && STATE.allProfiles[targetId]) {
      STATE.allProfiles[targetId].achievements = {};
      STATE.allProfiles[targetId].equippedBadge = null;
      STATE.allProfiles[targetId].achievement_stats = criarStatsVazios();
    }
    if (STATE.currentProfile && STATE.currentProfile.id === targetId) {
      STATE.currentProfile.achievements = {};
      STATE.currentProfile.equippedBadge = null;
      STATE.currentProfile.achievement_stats = criarStatsVazios();
    }
    if (STATE.currentUser && targetId !== 'demo') {
      try {
        await set(ref(db, `users/${STATE.currentUser.uid}/profiles/${targetId}/achievements`), {});
        await set(ref(db, `users/${STATE.currentUser.uid}/profiles/${targetId}/equippedBadge`), null);
        await set(ref(db, `users/${STATE.currentUser.uid}/profiles/${targetId}/achievement_stats`), criarStatsVazios());
      } catch (e) {}
    }

    renderizarModalConquistas();
    renderProfilesPage();
    updateHeaderProfileMenu();
    showToast("🔒 Todas as insígnias e contadores foram resetados para bloqueados!", "info");
  };

  // ============================================================
  // MOTOR DE NAVEGAÇÃO ESPACIAL & CONTROLE REMOTO (TV BOX / ANDROID TV)
  // ============================================================
  const TVNavigation = {
    active: false,
    currentFocused: null,

    // Verifica se o dispositivo atual é uma TV Box, Smart TV ou Android TV
    isTVDevice() {
      const ua = navigator.userAgent;
      const isTVUa = /Android.*(TV|Large|SmartTV)|AFT|GoogleTV|AppleTV|HbbTV|NetCast|Tizen|Web0S|Roku|Nexus Player|BRAVIA|MiBOX|TX9|MXQ/i.test(ua);
      const isAndroidNoTouch = /Android/i.test(ua) && (!('ontouchstart' in window) || navigator.maxTouchPoints === 0) && window.innerWidth >= 960;
      return isTVUa || isAndroidNoTouch;
    },

    // Ativa o Modo TV
    activate() {
      if (document.body.classList.contains('tv-mode')) return;
      document.body.classList.add('tv-mode');
      this.active = true;
      console.log("📺 Darkflix Modo TV Box ativado com sucesso!");
      
      // Focar inicialmente em um elemento inteligente
      setTimeout(() => {
        this.focusInitialElement();
      }, 300);
    },

    // Foca em um elemento inicial adequado na tela atual
    focusInitialElement() {
      if (DOM.cinemaMode && DOM.cinemaMode.classList.contains('active')) {
        return;
      }

      // Se houver modal aberto
      const activeModal = document.querySelector('.modal-backdrop.active, .modal.active');
      if (activeModal) {
        const firstFocusable = activeModal.querySelector('button, a, select, input, .pin-key');
        if (firstFocusable) {
          this.setFocus(firstFocusable);
          return;
        }
      }

      // Se estiver na tela de perfis
      if (STATE.currentPage === 'profiles' || (DOM.pages.profiles && DOM.pages.profiles.classList.contains('active'))) {
        const firstProfile = document.querySelector('#profiles-grid .profile-card');
        if (firstProfile) {
          this.setFocus(firstProfile);
          return;
        }
      }

      // Se estiver na home
      const heroWatchBtn = document.getElementById('hero-watch-btn');
      if (heroWatchBtn && heroWatchBtn.offsetParent !== null) {
        this.setFocus(heroWatchBtn);
        return;
      }

      const firstCard = document.querySelector('.movie-card, .btn');
      if (firstCard) {
        this.setFocus(firstCard);
      }
    },

    // Aplica o foco visual e suave no elemento
    setFocus(element) {
      if (!element) return;
      
      if (this.currentFocused && this.currentFocused !== element) {
        this.currentFocused.classList.remove('tv-focused');
      }

      this.currentFocused = element;
      element.classList.add('tv-focused');
      
      try {
        if (!element.hasAttribute('tabindex')) {
          element.setAttribute('tabindex', '0');
        }
        element.focus({ preventScroll: true });
        element.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      } catch (err) {
        console.warn("Erro ao focar elemento no Modo TV:", err);
      }
    },

    // Coleta todos os elementos focáveis válidos e visíveis na tela
    getFocusableCandidates() {
      const activeModal = document.querySelector('.modal-backdrop.active, .modal.active');
      const root = activeModal || document.body;

      const selectors = [
        'button:not([disabled])',
        'a[href]',
        'input:not([type="hidden"]):not([disabled])',
        'select:not([disabled])',
        '.movie-card',
        '.profile-card',
        '.canal-card',
        '.achievement-card',
        '.btn-equip-badge',
        '.pin-key',
        '.canal-tab-btn',
        '.publisher-card'
      ];

      const elements = Array.from(root.querySelectorAll(selectors.join(', ')));

      return elements.filter(el => {
        if (el.disabled || el.style.display === 'none' || el.style.visibility === 'hidden') return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });
    },

    // Navegação espacial baseada em coordenadas geométricas
    navigate(direction) {
      this.activate();

      // Tratamento especial para o Cinema Player ativo
      if (DOM.cinemaMode && DOM.cinemaMode.classList.contains('active')) {
        if (direction === 'left' && DOM.cinemaRewindBtn) {
          DOM.cinemaRewindBtn.click();
          showToast("⏪ Retroceder 10s", "info");
        } else if (direction === 'right' && DOM.cinemaForwardBtn) {
          DOM.cinemaForwardBtn.click();
          showToast("⏩ Avançar 10s", "info");
        }
        return;
      }

      const candidates = this.getFocusableCandidates();
      if (candidates.length === 0) return;

      let current = this.currentFocused;
      if (!current || !document.body.contains(current) || current.offsetParent === null) {
        current = document.activeElement;
      }

      if (!current || current === document.body || !candidates.includes(current)) {
        this.focusInitialElement();
        return;
      }

      const curRect = current.getBoundingClientRect();
      const curCenter = {
        x: curRect.left + curRect.width / 2,
        y: curRect.top + curRect.height / 2
      };

      let bestCandidate = null;
      let minDistance = Infinity;

      candidates.forEach(cand => {
        if (cand === current) return;

        const candRect = cand.getBoundingClientRect();
        const candCenter = {
          x: candRect.left + candRect.width / 2,
          y: candRect.top + candRect.height / 2
        };

        const dx = candCenter.x - curCenter.x;
        const dy = candCenter.y - curCenter.y;

        let isCorrectDirection = false;
        let primaryDist = 0;
        let crossDist = 0;

        switch (direction) {
          case 'right':
            isCorrectDirection = dx > 8 && Math.abs(dy) <= Math.max(candRect.height * 2.2, 180);
            primaryDist = dx;
            crossDist = Math.abs(dy);
            break;
          case 'left':
            isCorrectDirection = dx < -8 && Math.abs(dy) <= Math.max(candRect.height * 2.2, 180);
            primaryDist = Math.abs(dx);
            crossDist = Math.abs(dy);
            break;
          case 'down':
            isCorrectDirection = dy > 8;
            primaryDist = dy;
            crossDist = Math.abs(dx);
            break;
          case 'up':
            isCorrectDirection = dy < -8;
            primaryDist = Math.abs(dy);
            crossDist = Math.abs(dx);
            break;
        }

        if (isCorrectDirection) {
          const score = primaryDist + (crossDist * 2.2);
          if (score < minDistance) {
            minDistance = score;
            bestCandidate = cand;
          }
        }
      });

      if (bestCandidate) {
        this.setFocus(bestCandidate);
      }
    },

    // Mapeamento do Botão Voltar do Controle Remoto
    handleBack() {
      // 1. Fechar detalhe de conquista ou modal de conquistas (podem abrir por cima do player!)
      const achDetailOv = document.getElementById('achievement-detail-overlay');
      if (achDetailOv && achDetailOv.style.display === 'flex') {
        fecharDetalheConquista();
        return true;
      }
      const achModal = document.getElementById('achievements-modal');
      if (achModal && achModal.classList.contains('active')) {
        const closeBtn = document.getElementById('achievements-close-btn');
        if (closeBtn) closeBtn.click();
        return true;
      }

      // 2. Fechar player se estiver assistindo
      if (DOM.cinemaMode && DOM.cinemaMode.classList.contains('active')) {
        if (DOM.cinemaCloseBtn) {
          DOM.cinemaCloseBtn.click();
        }
        return true;
      }

      // 3. Fechar modal de detalhes do filme
      if (DOM.detailModal && DOM.detailModal.classList.contains('active')) {
        if (DOM.modalCloseBtn) {
          DOM.modalCloseBtn.click();
        }
        return true;
      }

      // 4. Fechar modal de PIN
      if (DOM.pinModal && DOM.pinModal.classList.contains('active')) {
        if (DOM.pinCloseBtn) {
          DOM.pinCloseBtn.click();
        }
        return true;
      }

      // 5. Fechar modal de edição de perfil ou avatar
      if (DOM.profileEditModal && DOM.profileEditModal.classList.contains('active')) {
        if (DOM.btnProfileCancel) DOM.btnProfileCancel.click();
        return true;
      }
      if (DOM.avatarPickerModal && DOM.avatarPickerModal.classList.contains('active')) {
        if (DOM.avatarPickerCloseBtn) DOM.avatarPickerCloseBtn.click();
        return true;
      }

      // 6. Fechar dropdown de categorias ou perfil
      if (DOM.navCategoriesWrapper && DOM.navCategoriesWrapper.classList.contains('open')) {
        DOM.navCategoriesWrapper.classList.remove('open');
        return true;
      }
      if (DOM.headerProfileWrapper && DOM.headerProfileWrapper.classList.contains('open')) {
        DOM.headerProfileWrapper.classList.remove('open');
        return true;
      }

      // 7. Se estiver em uma página diferente de home, voltar para home
      if (STATE.currentUser && STATE.currentProfile && STATE.currentPage !== 'home') {
        navigateTo('home');
        return true;
      }

      return false;
    },

    // Inicializa os ouvintes de teclado / controle remoto
    init() {
      if (this.isTVDevice()) {
        this.activate();
      }

      window.addEventListener('keydown', (e) => {
        const key = e.key;
        const keyCode = e.keyCode;

        const isUp = key === 'ArrowUp' || keyCode === 38 || keyCode === 19;
        const isDown = key === 'ArrowDown' || keyCode === 40 || keyCode === 20;
        const isLeft = key === 'ArrowLeft' || keyCode === 37 || keyCode === 21;
        const isRight = key === 'ArrowRight' || keyCode === 39 || keyCode === 22;
        const isOk = key === 'Enter' || keyCode === 13 || keyCode === 23 || keyCode === 66;
        const isBack = key === 'Escape' || key === 'Back' || keyCode === 27 || keyCode === 4 || (keyCode === 8 && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA');

        if (isUp || isDown || isLeft || isRight || isOk) {
          this.activate();
        }

        const isTyping = document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA');
        if (isTyping && (isLeft || isRight)) {
          return;
        }

        if (isUp) {
          e.preventDefault();
          this.navigate('up');
        } else if (isDown) {
          e.preventDefault();
          this.navigate('down');
        } else if (isLeft) {
          e.preventDefault();
          this.navigate('left');
        } else if (isRight) {
          e.preventDefault();
          this.navigate('right');
        } else if (isOk) {
          if (DOM.cinemaMode && DOM.cinemaMode.classList.contains('active')) {
            const vid = DOM.cinemaVideo;
            if (vid && vid.style.display !== 'none') {
              e.preventDefault();
              if (vid.paused) vid.play(); else vid.pause();
              return;
            }
          }
          if (this.currentFocused && typeof this.currentFocused.click === 'function') {
            this.currentFocused.click();
          }
        } else if (isBack) {
          const handled = this.handleBack();
          if (handled) {
            e.preventDefault();
          }
        }
      });
    }
  };

  // Expor globalmente para testes
  window.TVNavigation = TVNavigation;

  // ---------- Setup Core Event Bindings ----------
  async function initApp() {
    initDOM();
    initPlayerOverlay();
    TVNavigation.init();
    
    // Verificar se o dispositivo está banido
    const isBanned = await verificarDispositivoBanido();
    if (isBanned) return;
    // Listen for orientation change to handle landscape fullscreen visually and programmatically
    const handleOrientationChange = () => {
      // Don't auto-fullscreen if typing (focused on input/textarea)
      if (document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA')) {
        return;
      }

      if (DOM.cinemaMode && DOM.cinemaMode.classList.contains('active')) {
        const screenOrientation = window.screen && window.screen.orientation;
        const orientationType = screenOrientation && screenOrientation.type;
        
        let isLandscape = false;
        if (orientationType) {
          isLandscape = orientationType.includes('landscape');
        } else if (window.orientation !== undefined) {
          isLandscape = Math.abs(window.orientation) === 90;
        } else {
          isLandscape = window.innerWidth > window.innerHeight;
        }

        if (isLandscape && window.innerWidth <= 950) {
          try {
            const playerWrapper = document.querySelector('.cinema-player');
            if (playerWrapper) {
              if (playerWrapper.requestFullscreen) {
                playerWrapper.requestFullscreen().catch(err => {
                  console.warn("Fullscreen request rejected:", err);
                });
              } else if (playerWrapper.webkitRequestFullscreen) {
                playerWrapper.webkitRequestFullscreen();
              } else if (playerWrapper.msRequestFullscreen) {
                playerWrapper.msRequestFullscreen();
              }
            }
          } catch (e) {
            console.warn("Could not request native fullscreen automatically:", e);
          }
        }
      }
    };

    window.addEventListener('resize', handleOrientationChange);
    window.addEventListener('orientationchange', handleOrientationChange);

    // Generate Netflix-style scrolling posters backdrop
    generateAuthBackdrop();

    // Global Event Delegation for Movie/Series/Book Card clicks (Instant 0ms Modal opening)
    document.body.addEventListener('click', (e) => {
      const card = e.target.closest('.movie-card');
      if (!card) return;

      // Book card check
      const bookId = card.dataset.bookId || card.getAttribute('data-book-id');
      if (bookId || card.classList.contains('book-card') || card.dataset.type === 'book') {
        e.preventDefault();
        e.stopPropagation();
        const targetId = bookId || card.dataset.id;
        const book = DEFAULT_BOOKS.find(b => String(b.id) === String(targetId));
        if (book) {
          openBookReader(book);
        }
        return;
      }

      const rawId = card.dataset.id;
      if (!rawId) return;

      e.preventDefault();
      e.stopPropagation();

      const type = card.dataset.type || 'movie';
      const isNumericId = !isNaN(Number(rawId));
      const idNum = isNumericId ? Number(rawId) : rawId;

      // Extract instant info directly from the clicked card DOM element
      const cardTitle = card.querySelector('.movie-card-title')?.textContent || 'Carregando...';
      const cardPoster = card.querySelector('.movie-card-poster')?.src || '';
      const cardMeta = card.querySelector('.movie-card-meta')?.textContent || '';
      const cardRatingMatch = cardMeta.match(/★\s*([\d\.]+)/);
      const cardRating = cardRatingMatch ? parseFloat(cardRatingMatch[1]) : 8.5;
      const cardYearMatch = cardMeta.match(/\b(19\d\d|20\d\d)\b/);
      const cardYear = cardYearMatch ? cardYearMatch[1] : '2024';

      let instantDetails = {
        id: idNum,
        title: cardTitle,
        name: cardTitle,
        media_type: type,
        vote_average: cardRating,
        release_date: `${cardYear}-01-01`,
        poster: cardPoster,
        backdrop_path: null,
        overview: 'Carregando sinopse e detalhes completos...'
      };

      // Check local DEFAULT_MOVIES first for immediate rich data
      if (typeof DEFAULT_MOVIES !== 'undefined') {
        const localItem = DEFAULT_MOVIES.find(m => String(m.id) === String(rawId) || Number(m.id) === Number(rawId));
        if (localItem) {
          instantDetails = {
            id: localItem.id,
            title: localItem.title,
            name: localItem.title,
            media_type: localItem.type === 'series' ? 'tv' : 'movie',
            overview: localItem.description,
            vote_average: localItem.rating,
            release_date: `${localItem.year || 2024}-01-01`,
            poster_path: localItem.poster ? localItem.poster.replace('https://image.tmdb.org/t/p/w500', '') : '',
            backdrop_path: localItem.backdrop ? localItem.backdrop.replace('https://image.tmdb.org/t/p/original', '') : '',
            genres: localItem.genres ? localItem.genres.map(g => ({ name: g })) : []
          };
        }
      }

      // OPEN MODAL INSTANTLY (0ms latency!)
      openDetail(instantDetails);

      // Async fetch full TMDB data in background and update modal smoothly
      if (isNumericId) {
        tmdbFetch(`/${type}/${idNum}`).then(res => {
          if (res && !res.status_code && (res.title || res.name)) {
            res.media_type = type;
            openDetail(res);
          }
        }).catch(err => console.warn(`Background TMDB fetch para ID ${idNum} falhou`, err));
      }
    });

    // Listen to Firebase connection state to re-add participant if connection drops and reconnects
    const connectedRef = ref(db, ".info/connected");
    onValue(connectedRef, (snap) => {
      if (snap.val() === true) {
        if (STATE.roomActive && STATE.roomCode && STATE.currentProfile) {
          const participantRef = ref(db, `watch_parties/${STATE.roomCode}/participants/${STATE.currentProfile.id}`);
          set(participantRef, {
            id: STATE.currentProfile.id,
            uid: STATE.currentUser.uid,
            name: STATE.currentProfile.name,
            avatar: STATE.currentProfile.avatar || PRESET_AVATARS[0].url,
            isHost: STATE.isHost,
            isSpeaking: STATE.isMicActive,
            joinedAt: Date.now()
          }).then(() => {
            onDisconnect(participantRef).remove().catch(e => console.warn("Erro no onDisconnect:", e));
          }).catch(e => console.warn("Erro ao re-registrar participante após reconexão:", e));
        }
      }
    });

    // Render and bind Mobile categories accordion
    if (DOM.mobileMoviesList && DOM.mobileSeriesList) {
      // 1. Populate Lists
      const genresList = Object.keys(PORTUGUESE_GENRES);
      
      DOM.mobileMoviesList.innerHTML = genresList.map(name => `
        <button class="mobile-category-item" data-genre="${name}">${name}</button>
      `).join('');
      
      DOM.mobileSeriesList.innerHTML = genresList.map(name => `
        <button class="mobile-category-item" data-genre="${name}">${name}</button>
      `).join('');

      // 2. Bind Triggers (Accordion Toggle)
      DOM.mobileMoviesTrigger.onclick = (e) => {
        e.preventDefault();
        DOM.mobileMoviesTrigger.classList.toggle('active');
        DOM.mobileMoviesList.classList.toggle('open');
        
        // Auto-close other accordion for a premium accordion feel
        DOM.mobileSeriesTrigger.classList.remove('active');
        DOM.mobileSeriesList.classList.remove('open');
      };

      DOM.mobileSeriesTrigger.onclick = (e) => {
        e.preventDefault();
        DOM.mobileSeriesTrigger.classList.toggle('active');
        DOM.mobileSeriesList.classList.toggle('open');
        
        // Auto-close other accordion for a premium accordion feel
        DOM.mobileMoviesTrigger.classList.remove('active');
        DOM.mobileMoviesList.classList.remove('open');
      };

      // 3. Bind Item Click Navigation
      DOM.mobileMoviesList.querySelectorAll('.mobile-category-item').forEach(item => {
        item.onclick = (e) => {
          e.preventDefault();
          const genre = item.dataset.genre;
          navigateToGenre('movies', genre);
        };
      });

      DOM.mobileSeriesList.querySelectorAll('.mobile-category-item').forEach(item => {
        item.onclick = (e) => {
          e.preventDefault();
          const genre = item.dataset.genre;
          navigateToGenre('series', genre);
        };
      });
    }

    // Render and bind Mobile Animes categories accordion
    if (DOM.mobileAnimesList && DOM.mobileAnimesTrigger) {
      const animeGenresList = Object.keys(ANIME_GENRES);
      
      DOM.mobileAnimesList.innerHTML = animeGenresList.map(name => `
        <button class="mobile-category-item" data-genre="${name}">${name}</button>
      `).join('');

      DOM.mobileAnimesTrigger.onclick = (e) => {
        e.preventDefault();
        DOM.mobileAnimesTrigger.classList.toggle('active');
        DOM.mobileAnimesList.classList.toggle('open');
        
        // Auto-close other accordions
        DOM.mobileMoviesTrigger.classList.remove('active');
        DOM.mobileMoviesList.classList.remove('open');
        DOM.mobileSeriesTrigger.classList.remove('active');
        DOM.mobileSeriesList.classList.remove('open');
      };

      // Also close anime accordion when opening movies or series
      const origMoviesTrigger = DOM.mobileMoviesTrigger.onclick;
      DOM.mobileMoviesTrigger.onclick = (e) => {
        e.preventDefault();
        DOM.mobileMoviesTrigger.classList.toggle('active');
        DOM.mobileMoviesList.classList.toggle('open');
        DOM.mobileSeriesTrigger.classList.remove('active');
        DOM.mobileSeriesList.classList.remove('open');
        DOM.mobileAnimesTrigger.classList.remove('active');
        DOM.mobileAnimesList.classList.remove('open');
      };

      DOM.mobileSeriesTrigger.onclick = (e) => {
        e.preventDefault();
        DOM.mobileSeriesTrigger.classList.toggle('active');
        DOM.mobileSeriesList.classList.toggle('open');
        DOM.mobileMoviesTrigger.classList.remove('active');
        DOM.mobileMoviesList.classList.remove('open');
        DOM.mobileAnimesTrigger.classList.remove('active');
        DOM.mobileAnimesList.classList.remove('open');
      };

      DOM.mobileAnimesList.querySelectorAll('.mobile-category-item').forEach(item => {
        item.onclick = (e) => {
          e.preventDefault();
          const genre = item.dataset.genre;
          navigateToGenre('animes', genre);
        };
      });
    }

    // Render and bind Mobile Books & HQs categories accordion
    if (DOM.mobileBooksList && DOM.mobileBooksTrigger) {
      DOM.mobileBooksList.innerHTML = BOOK_GENRES.map(name => `
        <button class="mobile-category-item" data-genre="${name}">${name}</button>
      `).join('');

      DOM.mobileBooksTrigger.onclick = (e) => {
        e.preventDefault();
        DOM.mobileBooksTrigger.classList.toggle('active');
        DOM.mobileBooksList.classList.toggle('open');
        
        DOM.mobileMoviesTrigger.classList.remove('active');
        DOM.mobileMoviesList.classList.remove('open');
        DOM.mobileSeriesTrigger.classList.remove('active');
        DOM.mobileSeriesList.classList.remove('open');
        if (DOM.mobileAnimesTrigger) {
          DOM.mobileAnimesTrigger.classList.remove('active');
          DOM.mobileAnimesList.classList.remove('open');
        }
      };

      DOM.mobileBooksList.querySelectorAll('.mobile-category-item').forEach(item => {
        item.onclick = (e) => {
          e.preventDefault();
          const genre = item.dataset.genre;
          switchPage('books');
          renderBooksPage(genre);
        };
      });
    }

    // Bind Book Reader Modal close, zoom and fullscreen events
    if (DOM.bookReaderCloseBtn) {
      DOM.bookReaderCloseBtn.onclick = closeBookReader;
    }
    if (DOM.bookReaderFullscreenBtn) {
      DOM.bookReaderFullscreenBtn.onclick = toggleBookReaderFullscreen;
    }

    const zoomInBtn = document.getElementById('book-reader-zoom-in');
    const zoomOutBtn = document.getElementById('book-reader-zoom-out');
    const zoomResetBtn = document.getElementById('book-reader-zoom-reset');

    if (zoomInBtn) zoomInBtn.onclick = () => changeBookReaderZoom(15);
    if (zoomOutBtn) zoomOutBtn.onclick = () => changeBookReaderZoom(-15);
    if (zoomResetBtn) zoomResetBtn.onclick = () => changeBookReaderZoom(0);
    if (DOM.bookReaderModal) {
      DOM.bookReaderModal.onclick = (e) => {
        if (e.target === DOM.bookReaderModal) {
          closeBookReader();
        }
      };
    }

    // Window header scroll glass effect
    window.addEventListener('scroll', () => {
      if (STATE.currentPage !== 'home') {
        DOM.header.classList.add('scrolled');
      } else {
        DOM.header.classList.toggle('scrolled', window.scrollY > 20);
      }
    });

    // Navigation bindings
    $$('.nav-link').forEach((link) => {
      link.addEventListener('click', (e) => {
        // Prevent "Categorias" button from triggering page navigation since it's a dropdown toggle
        if (link.id === 'nav-categories-btn') return;
        
        e.preventDefault();
        navigateTo(link.dataset.page);
      });
    });

    // Logo home click
    DOM.logoHome.addEventListener('click', () => {
      navigateTo('home');
    });

    // Menu Mobile toggle
    DOM.menuToggle.addEventListener('click', () => {
      DOM.menuToggle.classList.toggle('active');
      const isOpen = DOM.navMenu.classList.toggle('open');
      document.body.classList.toggle('menu-open', isOpen);
    });

    // ---------- Desktop Categories Dropdown ----------
    if (DOM.categoriesBtn && DOM.categoriesDropdown) {
      // Populate dropdown with genre sections
      const filmIcon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="2" y1="17" x2="7" y2="17"/><line x1="17" y1="7" x2="22" y2="7"/><line x1="17" y1="17" x2="22" y2="17"/></svg>';
      const tvIcon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="7" width="20" height="15" rx="2" ry="2"/><polyline points="17 2 12 7 7 2"/></svg>';
      const animeIcon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

      const movieGenres = Object.keys(PORTUGUESE_GENRES);
      const seriesGenreNames = ['Drama', 'Comédia', 'Ação', 'Crime', 'Ficção Científica', 'Mistério', 'Animação', 'Documentário', 'Romance', 'Terror'];
      const animeGenreNames = Object.keys(ANIME_GENRES);

      DOM.categoriesDropdown.innerHTML = `
        <div class="categories-section">
          <div class="categories-section-title">${filmIcon} Filmes</div>
          <div class="categories-grid">
            ${movieGenres.map(name => `<button class="category-pill" data-type="movies" data-genre="${name}">${name}</button>`).join('')}
          </div>
        </div>
        <div class="categories-section">
          <div class="categories-section-title">${tvIcon} Séries</div>
          <div class="categories-grid">
            ${seriesGenreNames.map(name => `<button class="category-pill" data-type="series" data-genre="${name}">${name}</button>`).join('')}
          </div>
        </div>
        <div class="categories-section">
          <div class="categories-section-title">${animeIcon} Animes</div>
          <div class="categories-grid">
            ${animeGenreNames.map(name => `<button class="category-pill" data-type="animes" data-genre="${name}">${name}</button>`).join('')}
          </div>
        </div>
        <div class="categories-section">
          <div class="categories-section-title">📚 Livros & HQs</div>
          <div class="categories-grid">
            ${BOOK_GENRES.map(name => `<button class="category-pill" data-type="books" data-genre="${name}">${name}</button>`).join('')}
          </div>
        </div>
      `;

      // Toggle dropdown
      DOM.categoriesBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        DOM.categoriesWrapper.classList.toggle('open');
      });

      // Close dropdown on outside click
      document.addEventListener('click', (e) => {
        if (!DOM.categoriesWrapper.contains(e.target)) {
          DOM.categoriesWrapper.classList.remove('open');
        }
      });

      // Navigate on pill click
      DOM.categoriesDropdown.querySelectorAll('.category-pill').forEach(pill => {
        pill.addEventListener('click', (e) => {
          e.preventDefault();
          const type = pill.dataset.type;
          const genre = pill.dataset.genre;
          DOM.categoriesWrapper.classList.remove('open');
          if (type === 'books') {
            switchPage('books');
            renderBooksPage(genre);
          } else {
            navigateToGenre(type, genre);
          }
        });
      });
    }

    // Search input bounce
    DOM.searchInput.addEventListener('input', (e) => {
      const val = e.target.value;
      if (STATE.searchDebounce) clearTimeout(STATE.searchDebounce);
      STATE.searchDebounce = setTimeout(() => {
        performSearch(val);
      }, 600);
    });

    // Close buttons modal & cinema
    DOM.modalCloseBtn.onclick = () => closeDetail();
    DOM.cinemaCloseBtn.onclick = () => closeCinema();

    // Next Episode button listener (below the embed player)
    if (DOM.cinemaNextEpBtn) DOM.cinemaNextEpBtn.onclick = () => playNextEpisode();


    // Modals backdrop clicks to close
    DOM.detailModal.onclick = (e) => {
      if (e.target === DOM.detailModal) closeDetail();
    };
    DOM.cinemaMode.onclick = (e) => {
      if (e.target === DOM.cinemaMode) closeCinema();
    };
    DOM.pinModal.onclick = (e) => {
      if (e.target === DOM.pinModal) closePinModal();
    };
    DOM.profileEditModal.onclick = (e) => {
      if (e.target === DOM.profileEditModal) closeProfileEditModal();
    };
    DOM.avatarPickerModal.onclick = (e) => {
      if (e.target === DOM.avatarPickerModal) closeAvatarPicker();
    };

    // Lightbox Modal click and close bindings
    if (DOM.chatImageModalCloseBtn && DOM.chatImageModal) {
      DOM.chatImageModalCloseBtn.onclick = () => {
        DOM.chatImageModal.classList.remove('active');
        document.body.style.overflow = '';
        if (DOM.chatImageLightboxImg) DOM.chatImageLightboxImg.src = '';
      };
      DOM.chatImageModal.onclick = (e) => {
        if (e.target === DOM.chatImageModal) {
          DOM.chatImageModal.classList.remove('active');
          document.body.style.overflow = '';
          if (DOM.chatImageLightboxImg) DOM.chatImageLightboxImg.src = '';
        }
      };
    }

    // Keyboard shortcuts: Profile PIN typing and ESC to close overlays
    document.addEventListener('keydown', (e) => {
      // 1. Profile PIN Modal: Support physical keyboard input (digits 0-9, Backspace, Delete)
      if (DOM.pinModal && DOM.pinModal.classList.contains('active')) {
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          handlePinInput(e.key);
          const btn = DOM.pinModal.querySelector(`.pin-key[data-key="${e.key}"]`);
          if (btn) {
            btn.classList.add('active');
            setTimeout(() => btn.classList.remove('active'), 120);
          }
          return;
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          handlePinBackspace();
          const btn = document.getElementById('pin-backspace');
          if (btn) {
            btn.classList.add('active');
            setTimeout(() => btn.classList.remove('active'), 120);
          }
          return;
        }
        if (e.key === 'Delete') {
          e.preventDefault();
          handlePinClear();
          const btn = document.getElementById('pin-clear');
          if (btn) {
            btn.classList.add('active');
            setTimeout(() => btn.classList.remove('active'), 120);
          }
          return;
        }
      }

      if (e.key === 'Escape') {
        closeDetail();
        closeCinema();
        closePinModal();
        closeProfileEditModal();
        closeAvatarPicker();
        if (DOM.chatImageModal && DOM.chatImageModal.classList.contains('active')) {
          DOM.chatImageModal.classList.remove('active');
          document.body.style.overflow = '';
          if (DOM.chatImageLightboxImg) DOM.chatImageLightboxImg.src = '';
        }
      }
    });

    // Bind sensor and container interactions to show/hide cinema controls in landscape
    const topSensor = document.getElementById('cinema-top-sensor');
    if (topSensor) {
      topSensor.addEventListener('touchstart', (e) => {
        showCinemaControls();
      }, { passive: true });
      topSensor.addEventListener('mouseenter', () => {
        showCinemaControls();
      });
    }

    if (DOM.cinemaMode) {
      DOM.cinemaMode.addEventListener('touchstart', (e) => {
        // Only show if they clicked the container and not the close button itself
        if (e.target !== DOM.cinemaIframe) {
          showCinemaControls();
        }
      }, { passive: true });
      DOM.cinemaMode.addEventListener('mousemove', () => {
        showCinemaControls();
      });
    }

    // Reveal cinema controls when focus shifts to cinema iframe (user touches or clicks video)
    window.addEventListener('blur', () => {
      if (DOM.cinemaMode && DOM.cinemaMode.classList.contains('active') && document.activeElement === DOM.cinemaIframe) {
        showCinemaControls();
      }
    });

    // Bind Hero Trailer controls
    if (DOM.heroTrailerPlayPause) {
      DOM.heroTrailerPlayPause.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        STATE.heroTrailerPlaying = !STATE.heroTrailerPlaying;
        sendTrailerCommand(DOM.heroTrailerIframe, STATE.heroTrailerPlaying ? 'playVideo' : 'pauseVideo');
        updateTrailerControlsUI('hero', STATE.heroTrailerPlaying, STATE.heroTrailerMuted);
      };
    }
    if (DOM.heroTrailerMuteUnmute) {
      DOM.heroTrailerMuteUnmute.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        STATE.heroTrailerMuted = !STATE.heroTrailerMuted;
        
        const iframe = DOM.heroTrailerIframe;
        if (iframe) {
          if (!STATE.heroTrailerMuted) {
            let src = iframe.src;
            if (src && src.includes('mute=1')) {
              // Recreate the iframe element to propagate the user gesture token (fixes WebView unmuted autoplay block)
              const parent = iframe.parentNode;
              const newIframe = document.createElement('iframe');
              newIframe.id = iframe.id;
              newIframe.style.cssText = iframe.style.cssText;
              newIframe.allow = iframe.allow;
              newIframe.referrerPolicy = iframe.referrerPolicy;
              newIframe.src = src.replace('mute=1', 'mute=0');
              parent.replaceChild(newIframe, iframe);
              DOM.heroTrailerIframe = newIframe;
              STATE.heroTrailerPlaying = true;
            } else {
              sendTrailerCommand(iframe, 'unMute');
              sendTrailerCommand(iframe, 'playVideo');
              STATE.heroTrailerPlaying = true;
            }
          } else {
            sendTrailerCommand(iframe, 'mute');
          }
        }
        updateTrailerControlsUI('hero', STATE.heroTrailerPlaying, STATE.heroTrailerMuted);
      };
    }

    // Bind Modal Trailer controls
    if (DOM.modalTrailerPlayPause) {
      DOM.modalTrailerPlayPause.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        STATE.modalTrailerPlaying = !STATE.modalTrailerPlaying;
        sendTrailerCommand(DOM.modalTrailerIframe, STATE.modalTrailerPlaying ? 'playVideo' : 'pauseVideo');
        updateTrailerControlsUI('modal', STATE.modalTrailerPlaying, STATE.modalTrailerMuted);
      };
    }
    if (DOM.modalTrailerMuteUnmute) {
      DOM.modalTrailerMuteUnmute.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        STATE.modalTrailerMuted = !STATE.modalTrailerMuted;
        
        const iframe = DOM.modalTrailerIframe;
        if (iframe) {
          if (!STATE.modalTrailerMuted) {
            let src = iframe.src;
            if (src && src.includes('mute=1')) {
              // Recreate the iframe element to propagate the user gesture token (fixes WebView unmuted autoplay block)
              const parent = iframe.parentNode;
              const newIframe = document.createElement('iframe');
              newIframe.id = iframe.id;
              newIframe.style.cssText = iframe.style.cssText;
              newIframe.allow = iframe.allow;
              newIframe.referrerPolicy = iframe.referrerPolicy;
              newIframe.src = src.replace('mute=1', 'mute=0');
              parent.replaceChild(newIframe, iframe);
              DOM.modalTrailerIframe = newIframe;
              STATE.modalTrailerPlaying = true;
            } else {
              sendTrailerCommand(iframe, 'unMute');
              sendTrailerCommand(iframe, 'playVideo');
              STATE.modalTrailerPlaying = true;
            }
          } else {
            sendTrailerCommand(iframe, 'mute');
          }
        }
        updateTrailerControlsUI('modal', STATE.modalTrailerPlaying, STATE.modalTrailerMuted);
      };
    }

    // Cinema controls buttons (Rewind, Forward, Fullscreen) removed from DOM

    // Bind Netflix System Actions
    DOM.authForm.onsubmit = (e) => handleAuthSubmit(e);
    DOM.btnAuthSwitch.onclick = (e) => {
      e.preventDefault();
      if (STATE.authMode === 'forgot') {
        setAuthMode('login');
      } else {
        switchAuthMode();
      }
    };

    const btnForgotPassword = document.getElementById('btn-forgot-password');
    if (btnForgotPassword) {
      btnForgotPassword.style.transition = 'color 0.2s ease';
      btnForgotPassword.onclick = (e) => {
        e.preventDefault();
        setAuthMode('forgot');
      };
      btnForgotPassword.onmouseenter = () => btnForgotPassword.style.color = '#e50914';
      btnForgotPassword.onmouseleave = () => btnForgotPassword.style.color = '#a0aec0';
    }

    // Password visibility toggle buttons
    document.querySelectorAll('.btn-toggle-password').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const inputGroup = btn.closest('.input-group');
        const input = inputGroup.querySelector('input[type="password"], input[type="text"]');
        const eyeOff = btn.querySelector('.eye-off');
        const eyeOn = btn.querySelector('.eye-on');
        if (input.type === 'password') {
          input.type = 'text';
          if (eyeOff) eyeOff.style.display = 'none';
          if (eyeOn) eyeOn.style.display = 'block';
        } else {
          input.type = 'password';
          if (eyeOff) eyeOff.style.display = 'block';
          if (eyeOn) eyeOn.style.display = 'none';
        }
      });
    });

    DOM.btnDropdownManage.onclick = (e) => {
      e.preventDefault();
      navigateTo('profiles');
      setTimeout(() => {
        toggleManageProfilesMode();
      }, 50);
    };

    const btnDropdownWatchlist = document.getElementById('btn-dropdown-watchlist');
    if (btnDropdownWatchlist) {
      btnDropdownWatchlist.onclick = (e) => {
        e.preventDefault();
        navigateTo('favorites');
        // Close dropdown
        DOM.profileDropdown.classList.remove('active');
        DOM.headerProfileWrapper.classList.remove('open');
      };
    }

    // Bind Acesso e Aparelhos button
    const btnDropdownDevices = document.getElementById('btn-dropdown-devices');
    if (btnDropdownDevices) {
      btnDropdownDevices.onclick = async (e) => {
        e.preventDefault();
        DOM.profileDropdown.classList.remove('active');
        DOM.headerProfileWrapper.classList.remove('open');
        const autorizado = await verificarAcessoAparelhos();
        if (autorizado) {
          navigateTo('devices');
        }
      };
    }

    const btnProfilesDevices = document.getElementById('btn-profiles-devices');
    if (btnProfilesDevices) {
      btnProfilesDevices.onclick = async (e) => {
        e.preventDefault();
        const autorizado = await verificarAcessoAparelhos();
        if (autorizado) {
          navigateTo('devices');
        }
      };
    }

    // Bind Salas buttons
    const btnDropdownRooms = document.getElementById('btn-dropdown-rooms');
    if (btnDropdownRooms) {
      btnDropdownRooms.onclick = (e) => {
        e.preventDefault();
        DOM.profileDropdown.classList.remove('active');
        DOM.headerProfileWrapper.classList.remove('open');
        navigateTo('rooms');
      };
    }

    const btnProfilesRooms = document.getElementById('btn-profiles-rooms');
    if (btnProfilesRooms) {
      btnProfilesRooms.onclick = (e) => {
        e.preventDefault();
        navigateTo('rooms');
      };
    }

    const btnRoomsBackHome = document.getElementById('btn-rooms-back-home');
    if (btnRoomsBackHome) {
      btnRoomsBackHome.onclick = (e) => {
        e.preventDefault();
        if (STATE.currentProfile) {
          navigateTo('home');
        } else {
          navigateTo('profiles');
        }
      };
    }

    // Bind Devices Page back button
    const btnDevicesBackHome = document.getElementById('btn-devices-back-home');
    if (btnDevicesBackHome) {
      btnDevicesBackHome.onclick = (e) => {
        e.preventDefault();
        if (STATE.currentProfile) {
          navigateTo('home');
        } else {
          navigateTo('profiles');
        }
      };
    }

    // Bind Save Device Nickname button
    const btnSaveDeviceName = document.getElementById('btn-save-device-name');
    if (btnSaveDeviceName) {
      btnSaveDeviceName.onclick = async (e) => {
        e.preventDefault();
        const input = document.getElementById('current-device-name-input');
        const nickname = input ? input.value.trim() : "";
        
        if (!nickname) {
          localStorage.removeItem('darkflix_device_nickname');
        } else {
          localStorage.setItem('darkflix_device_nickname', nickname);
        }
        
        // Atualizar sessão no Firebase com o novo apelido
        await registrarSessaoAtiva();
        showToast(nickname ? `Apelido salvo: "${nickname}"` : "Apelido removido.", "success");
        renderizarPaginaAparelhos();
      };
    }

    DOM.btnDropdownLogout.onclick = (e) => {
      e.preventDefault();
      handleLogout();
    };

    // Bindings de Assinatura e Ativação
    const activationForm = document.getElementById('activation-form');
    if (activationForm) {
      activationForm.onsubmit = async (e) => {
        e.preventDefault();
        const keyInput = document.getElementById('activation-key-input');
        if (keyInput) {
          const keyVal = keyInput.value.trim().toUpperCase();
          if (keyVal) {
            await ativarContaComKey(keyVal);
          }
        }
      };
    }

    const btnActivationLogout = document.getElementById('btn-activation-logout');
    if (btnActivationLogout) {
      btnActivationLogout.onclick = (e) => {
        e.preventDefault();
        handleLogout();
      };
    }

    const btnDropdownSub = document.getElementById('btn-dropdown-subscription');
    if (btnDropdownSub) {
      btnDropdownSub.onclick = (e) => {
        e.preventDefault();
        DOM.profileDropdown.classList.remove('active');
        DOM.headerProfileWrapper.classList.remove('open');
        abrirPaginaDetalhesAssinatura();
      };
    }

    const btnSubBackHome = document.getElementById('btn-sub-back-home');
    if (btnSubBackHome) {
      btnSubBackHome.onclick = (e) => {
        e.preventDefault();
        if (STATE.currentProfile) {
          navigateTo('home');
        } else {
          navigateTo('profiles');
        }
      };
    }

    // Bindings do Gerador de Keys (Admin)
    const btnGenerateKey = document.getElementById('admin-btn-generate-key');
    if (btnGenerateKey) {
      btnGenerateKey.onclick = (e) => {
        e.preventDefault();
        const planSelect = document.getElementById('admin-key-plan');
        const plan = planSelect ? planSelect.value : 'mensal';
        adminGerarNovaKey(plan);
      };
    }

    const btnCopyKey = document.getElementById('admin-btn-copy-key');
    if (btnCopyKey) {
      btnCopyKey.onclick = (e) => {
        e.preventDefault();
        const keyValEl = document.getElementById('admin-generated-key-value');
        if (keyValEl) {
          navigator.clipboard.writeText(keyValEl.innerText);
          showToast("Key copiada para a área de transferência!", "success");
        }
      };
    }

    // Bindings de Conquistas & Insígnias
    const btnDropdownAchievements = document.getElementById('btn-dropdown-achievements');
    if (btnDropdownAchievements) {
      btnDropdownAchievements.onclick = (e) => {
        e.preventDefault();
        DOM.profileDropdown.classList.remove('active');
        DOM.headerProfileWrapper.classList.remove('open');
        abrirModalConquistas();
      };
    }

    const btnProfilesAchievements = document.getElementById('btn-profiles-achievements');
    if (btnProfilesAchievements) {
      btnProfilesAchievements.onclick = (e) => {
        e.preventDefault();
        abrirModalConquistas();
      };
    }

    const achievementsCloseBtn = document.getElementById('achievements-close-btn');
    if (achievementsCloseBtn) {
      achievementsCloseBtn.onclick = (e) => {
        e.preventDefault();
        fecharModalConquistas();
      };
    }

    const btnDevTestPopup = document.getElementById('btn-dev-test-popup');
    if (btnDevTestPopup) {
      btnDevTestPopup.onclick = (e) => {
        e.preventDefault();
        window.testarConquista();
      };
    }

    const btnDevUnlockAll = document.getElementById('btn-dev-unlock-all');
    if (btnDevUnlockAll) {
      btnDevUnlockAll.onclick = (e) => {
        e.preventDefault();
        window.desbloquearTodasConquistas();
      };
    }

    const btnDevResetAll = document.getElementById('btn-dev-reset-all');
    if (btnDevResetAll) {
      btnDevResetAll.onclick = (e) => {
        e.preventDefault();
        window.resetarConquistas();
      };
    }

    const btnUnequipBadge = document.getElementById('btn-unequip-badge');
    if (btnUnequipBadge) {
      btnUnequipBadge.onclick = (e) => {
        e.preventDefault();
        equiparInsigniaPerfil(null);
      };
    }

    const achFilterBar = document.getElementById('achievements-filter-bar');
    if (achFilterBar) {
      achFilterBar.addEventListener('click', (e) => {
        const pill = e.target.closest('.ach-filter-pill');
        if (!pill) return;
        STATE.achievementFilter = pill.dataset.filter || 'todas';
        renderizarModalConquistas();
      });
    }

    const achModalBackdrop = document.getElementById('achievements-modal');
    if (achModalBackdrop) {
      achModalBackdrop.addEventListener('click', (e) => {
        if (e.target === achModalBackdrop) fecharModalConquistas();
      });
    }

    const achDetailCloseBtn = document.getElementById('ach-detail-close-btn');
    if (achDetailCloseBtn) {
      achDetailCloseBtn.onclick = () => fecharDetalheConquista();
    }

    const achDetailOverlay = document.getElementById('achievement-detail-overlay');
    if (achDetailOverlay) {
      achDetailOverlay.addEventListener('click', (e) => {
        if (e.target === achDetailOverlay) fecharDetalheConquista();
      });
    }

    DOM.btnManageProfiles.onclick = (e) => {
      e.preventDefault();
      toggleManageProfilesMode();
    };

    DOM.pinCloseBtn.onclick = (e) => {
      e.preventDefault();
      closePinModal();
    };

    DOM.pinModal.querySelectorAll('.pin-key[data-key]').forEach(btn => {
      btn.onclick = () => handlePinInput(btn.dataset.key);
    });

    document.getElementById('pin-clear').onclick = () => handlePinClear();
    document.getElementById('pin-backspace').onclick = () => handlePinBackspace();

    DOM.btnChangeAvatar.onclick = (e) => {
      e.preventDefault();
      openAvatarPicker();
    };

    DOM.btnProfileSave.onclick = (e) => {
      e.preventDefault();
      saveProfileData();
    };

    DOM.btnProfileCancel.onclick = (e) => {
      e.preventDefault();
      closeProfileEditModal();
    };

    DOM.btnProfileDelete.onclick = (e) => {
      e.preventDefault();
      deleteProfileData();
    };

    DOM.avatarPickerCloseBtn.onclick = (e) => {
      e.preventDefault();
      closeAvatarPicker();
    };

    // Profile dropdown toggle in header
    if (DOM.profileMenuBtn) {
      DOM.profileMenuBtn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        DOM.profileDropdown.classList.toggle('active');
        DOM.headerProfileWrapper.classList.toggle('open');
      };
    }

    // Close profile dropdown on outside click
    document.addEventListener('click', (e) => {
      if (DOM.headerProfileWrapper && !DOM.headerProfileWrapper.contains(e.target)) {
        DOM.profileDropdown.classList.remove('active');
        DOM.headerProfileWrapper.classList.remove('open');
      }
    });

    // ---------- Picture-in-Picture (PiP) Setup ----------
    const canalPipBtn = document.getElementById('canal-pip-btn');
    const cinemaPipBtn = document.getElementById('cinema-pip-btn');
    const isPiPSupported = ('documentPictureInPicture' in window) || document.pictureInPictureEnabled || false;

    // Reusable function to open Document Picture-in-Picture for iframe player
    async function abrirIframeDocumentPip() {
      if (!('documentPictureInPicture' in window)) return;
      if (window.activeCinemaPipWindow) {
        window.activeCinemaPipWindow.close();
        return;
      }

      try {
        const playerWrapper = document.querySelector('.cinema-player');
        if (!playerWrapper) return;

        const originalParent = playerWrapper.parentElement;
        const originalSibling = playerWrapper.nextElementSibling;

        const pipWindow = await window.documentPictureInPicture.requestWindow({
          width: 854,
          height: 480
        });

        window.activeCinemaPipWindow = pipWindow;
        showToast("Modo minimizado (PiP) ativado!", "success");
        registrarSessaoAtiva();

        // Copiar estilos para a nova janela PiP
        [...document.styleSheets].forEach((styleSheet) => {
          try {
            const cssRules = [...styleSheet.cssRules].map((rule) => rule.cssText).join('');
            const style = document.createElement('style');
            style.textContent = cssRules;
            pipWindow.document.head.appendChild(style);
          } catch (e) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = styleSheet.href;
            pipWindow.document.head.appendChild(link);
          }
        });

        // Estilizar a janela flutuante
        pipWindow.document.body.style.margin = '0';
        pipWindow.document.body.style.backgroundColor = '#000';
        pipWindow.document.body.style.overflow = 'hidden';

        // Fazer o wrapper ocupar toda a janela PiP
        playerWrapper.style.width = '100vw';
        playerWrapper.style.height = '100vh';
        playerWrapper.style.position = 'fixed';
        playerWrapper.style.top = '0';
        playerWrapper.style.left = '0';

        pipWindow.document.body.append(playerWrapper);

        // Ao fechar a janela, restaurar para a página original
        pipWindow.addEventListener("pagehide", () => {
          window.activeCinemaPipWindow = null;
          playerWrapper.style.width = '';
          playerWrapper.style.height = '';
          playerWrapper.style.position = '';
          playerWrapper.style.top = '';
          playerWrapper.style.left = '';
          
          if (originalSibling) {
            originalParent.insertBefore(playerWrapper, originalSibling);
          } else {
            originalParent.appendChild(playerWrapper);
          }
          showToast("Saindo do modo minimizado (PiP)", "info");
          registrarSessaoAtiva();
        });

      } catch (err) {
        console.error("Erro ao abrir Document PiP:", err);
        showToast("Permita pop-ups/janelas separadas para este site usar o PiP!", "error");
      }
    }

    if (isPiPSupported) {
      if (canalPipBtn) canalPipBtn.style.display = 'inline-flex';
      if (cinemaPipBtn) cinemaPipBtn.style.display = 'inline-flex';

      // Live Channels PiP click handler
      if (canalPipBtn) {
        canalPipBtn.onclick = async (e) => {
          e.preventDefault();
          const clapprVideo = document.querySelector('#canal-player video');
          if (clapprVideo) {
            try {
              if (document.pictureInPictureElement) {
                await document.exitPictureInPicture();
                showToast("Saindo do modo minimizado (PiP)", "info");
              } else {
                await clapprVideo.requestPictureInPicture();
                showToast("Modo minimizado (PiP) ativado!", "success");
              }
            } catch (err) {
              console.error("Erro ao ativar PiP no canal:", err);
              showToast("Não foi possível minimizar o canal.", "error");
            }
          } else {
            showToast("Nenhum vídeo carregado no player ainda.", "info");
          }
        };
      }

      // Cinema local video PiP click handler
      if (cinemaPipBtn) {
        const cinemaVid = DOM.cinemaVideo;
        if (cinemaVid) {
          cinemaVid.addEventListener('enterpictureinpicture', () => registrarSessaoAtiva());
          cinemaVid.addEventListener('leavepictureinpicture', () => registrarSessaoAtiva());
          cinemaVid.addEventListener('play', () => registrarSessaoAtiva());
          cinemaVid.addEventListener('pause', () => registrarSessaoAtiva());
        }

        cinemaPipBtn.onclick = async (e) => {
          e.preventDefault();
          const cinemaVid = DOM.cinemaVideo;
          
          // Caso 1: Se estiver reproduzindo um vídeo local direto
          if (cinemaVid && DOM.cinemaMode.classList.contains('active') && cinemaVid.style.display !== 'none') {
            try {
              if (document.pictureInPictureElement) {
                await document.exitPictureInPicture();
                showToast("Saindo do modo minimizado (PiP)", "info");
              } else {
                await cinemaVid.requestPictureInPicture();
                showToast("Modo minimizado (PiP) ativado!", "success");
              }
            } catch (err) {
              console.error("Erro ao ativar PiP no cinema:", err);
              showToast("Não foi possível minimizar o player.", "error");
            }
            return;
          }

          // Caso 2: Se estiver usando o iframe (players externos), usamos o Document Picture-in-Picture no PC
          if ('documentPictureInPicture' in window) {
            await abrirIframeDocumentPip();
          } else {
            // Caso 3: Celular ou navegadores antigos
            showToast("📱 Celular: Ative a tela cheia no player do filme e volte à tela inicial do celular para ativar o PiP nativo!", "info");
          }
        };
      }
    }


    // Auto-trigger PiP when app is minimized or tab is switched (Page Visibility API)
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        // Auto PiP for Live Channel Clappr player
        const clapprVideo = document.querySelector('#canal-player video');
        if (clapprVideo && !clapprVideo.paused) {
          try {
            if (isPiPSupported && !document.pictureInPictureElement) {
              clapprVideo.requestPictureInPicture();
            }
          } catch (e) {
            console.warn("Auto PiP falhou para o canal:", e);
          }
        }

        // Auto PiP for Cinema local video
        const cinemaVid = DOM.cinemaVideo;
        if (cinemaVid && !cinemaVid.paused && DOM.cinemaMode.classList.contains('active') && cinemaVid.style.display !== 'none') {
          try {
            if (isPiPSupported && !document.pictureInPictureElement) {
              cinemaVid.requestPictureInPicture();
            }
          } catch (e) {
            console.warn("Auto PiP falhou para cinema video:", e);
          }
        }

        // Auto PiP for iframe player (using Document Picture-in-Picture) — desktop only
        const isDesktop = window.innerWidth > 950 && !('ontouchstart' in window);
        if (isDesktop && DOM.cinemaMode && DOM.cinemaMode.classList.contains('active') && DOM.cinemaIframe && DOM.cinemaIframe.style.display !== 'none' && !window.activeCinemaPipWindow) {
          try {
            abrirIframeDocumentPip();
          } catch (e) {
            console.warn("Auto PiP falhou para iframe:", e);
          }
        }

        // Aguarda a transição de PiP ser concluída (se houver) e atualiza o banco de dados
        setTimeout(() => {
          registrarSessaoAtiva();
        }, 800);
      } else {
        // Quando a aba recuperar visibilidade, restauramos automaticamente o player de qualquer PiP ativo
        if (window.activeCinemaPipWindow) {
          try {
            window.activeCinemaPipWindow.close();
          } catch (e) {
            console.warn("Falha ao fechar auto PiP:", e);
          }
        }
        if (document.pictureInPictureElement) {
          try {
            document.exitPictureInPicture();
          } catch (e) {
            console.warn("Falha ao sair do PiP nativo:", e);
          }
        }
        // Quando a aba voltar a ficar ativa, atualiza imediatamente
        registrarSessaoAtiva();
      }
    });

    // Limpar o status de visualização quando o usuário fechar a aba/navegador
    window.addEventListener('pagehide', () => {
      if (STATE.currentUser) {
        try {
          const sid = obterSessionId();
          const currentlyWatchingRef = ref(db, `users/${STATE.currentUser.uid}/sessions/${sid}/currentlyWatching`);
          // Execução síncrona/imediata tentativa de setar como null antes do unload completo
          set(currentlyWatchingRef, null);
        } catch (e) {}
      }
    });

    // Bind Canal Category tabs dinamicamente
    document.querySelectorAll('.canal-tab-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.preventDefault();
        document.querySelectorAll('.canal-tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        STATE.selectedCanalCategory = btn.dataset.category || 'aberto';
        renderCanaisPage();
      };
    });

    // Inicializar Watch Party
    initWatchPartyEvents();
  }

  // ---------- Load Profiles from DB ----------
  async function loadProfilesFromDatabase() {
    if (!STATE.currentUser) return;
    try {
      const dbRef = ref(db);
      const snapshot = await get(child(dbRef, `users/${STATE.currentUser.uid}/profiles`));
      if (snapshot.exists()) {
        STATE.allProfiles = snapshot.val();
      } else {
        STATE.allProfiles = {};
      }
    } catch (err) {
      console.error("Error loading profiles:", err);
    }
  }

  // ---------- Render Profiles Page ----------
  function renderProfilesPage() {
    STATE.manageProfilesMode = false;
    DOM.btnManageProfiles.classList.remove('active');
    DOM.btnManageProfiles.textContent = "Gerenciar Perfis";
    document.getElementById('profiles-screen-title').textContent = "Quem está assistindo?";

    let html = '';
    const profileIds = Object.keys(STATE.allProfiles);

    profileIds.forEach(id => {
      const p = STATE.allProfiles[id];
      const hasPin = p.pin && p.pin.length === 4;
      const equippedBadgeId = p.equippedBadge || localStorage.getItem(`darkflix_equipped_badge_${id}`);
      const equippedBadge = equippedBadgeId ? CONQUISTAS_CATALOGO.find(c => c.id === equippedBadgeId) : null;

      html += `
        <div class="profile-card" data-id="${id}">
          <div class="profile-avatar-wrapper">
            <img src="${p.avatar || PRESET_AVATARS[0].url}" alt="${p.name}">
            ${hasPin ? `<div class="profile-lock-icon" title="Perfil com PIN"><svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></div>` : ''}
            ${equippedBadge ? `<div class="profile-avatar-badge-emblem" title="Insígnia: ${escapeHtmlAch(equippedBadge.nome)}">${equippedBadge.imagem ? `<img src="${equippedBadge.imagem}" alt="${escapeHtmlAch(equippedBadge.nome)}">` : `<div class="profile-avatar-badge-emblem-icon">${obterSvgEmblema(equippedBadge)}</div>`}</div>` : ''}
          </div>
          <div class="profile-name">${p.name}</div>
          ${equippedBadge ? `<div class="profile-badge-caption" title="${equippedBadge.nome}">🏆 ${equippedBadge.nome}</div>` : ''}
        </div>
      `;
    });

    if (profileIds.length < 5) {
      html += `
        <div class="profile-card profile-add-btn" id="btn-add-profile-trigger">
          <div class="profile-avatar-wrapper">
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </div>
          <div class="profile-name">Adicionar Perfil</div>
        </div>
      `;
    }

    DOM.profilesGrid.innerHTML = html;

    DOM.profilesGrid.querySelectorAll('.profile-card').forEach(card => {
      card.onclick = () => {
        const id = card.dataset.id;
        if (!id) {
          openProfileEditModal(null);
          return;
        }

        if (STATE.manageProfilesMode) {
          openProfileEditModal(id);
        } else {
          attemptSelectProfile(id);
        }
      };
    });
  }

  // ---------- Toggle Manage Profiles Mode ----------
  function toggleManageProfilesMode() {
    STATE.manageProfilesMode = !STATE.manageProfilesMode;
    DOM.btnManageProfiles.classList.toggle('active', STATE.manageProfilesMode);
    
    if (STATE.manageProfilesMode) {
      DOM.btnManageProfiles.textContent = "Concluído";
      document.getElementById('profiles-screen-title').textContent = "Gerenciar Perfis:";
      
      DOM.profilesGrid.querySelectorAll('.profile-card').forEach(card => {
        const id = card.dataset.id;
        if (id) {
          card.classList.add('manage-mode');
          
          const avatarWrapper = card.querySelector('.profile-avatar-wrapper');
          const editIcon = document.createElement('div');
          editIcon.className = 'profile-edit-icon';
          editIcon.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`;
          avatarWrapper.appendChild(editIcon);
        }
      });
    } else {
      renderProfilesPage();
    }
  }

  // ---------- Attempt Profile Selection (PIN verification) ----------
  function attemptSelectProfile(profileId) {
    const p = STATE.allProfiles[profileId];
    if (!p) return;

    if (p.pin && p.pin.length === 4) {
      openPinModal(profileId);
    } else {
      selectProfile(profileId);
    }
  }

  // ---------- Select Profile and Enter App ----------
  async function selectProfile(profileId) {
    if (!STATE.allProfiles || Object.keys(STATE.allProfiles).length === 0) {
      await loadProfilesFromDatabase();
    }
    
    const p = STATE.allProfiles[profileId];
    if (!p) return;

    STATE.currentProfile = { id: profileId, ...p };
    localStorage.setItem('darkflix_active_profile_id', profileId);

    // Registrar a sessão em background, sem await para não bloquear a interface
    registrarSessaoAtiva();

    STATE.favorites = p.favorites ? Object.values(p.favorites) : [];
    STATE.inProgress = p.in_progress ? Object.values(p.in_progress).sort((a,b) => b.timestamp - a.timestamp) : [];

    // Sincronizar conquistas retroativamente com base no que o perfil já assistiu
    sincronizarConquistasDoHistorico(true).catch(() => {});

    showToast(`Bem-vindo de volta, ${p.name}!`, 'success');
    updateHeaderProfileMenu();
    navigateTo('home');

    // Verificar se há uma sala pendente para auto-entrar
    const urlParams = new URLSearchParams(window.location.search);
    const roomCode = urlParams.get('room') || localStorage.getItem('darkflix_pending_room_code');
    if (roomCode) {
      localStorage.removeItem('darkflix_pending_room_code');
      setTimeout(() => {
        joinWatchPartyRoom(roomCode);
      }, 500);
    }
  }

  // ---------- Update Header Profile Dropdown ----------
  function updateHeaderProfileMenu() {
    if (!STATE.currentProfile) {
      DOM.headerProfileWrapper.style.display = 'none';
      return;
    }

    DOM.headerProfileWrapper.style.display = 'block';
    DOM.headerAvatar.src = STATE.currentProfile.avatar || PRESET_AVATARS[0].url;

    const headerProfileName = document.getElementById('header-profile-name');
    if (headerProfileName) {
      const equippedBadgeId = STATE.currentProfile.equippedBadge || localStorage.getItem(`darkflix_equipped_badge_${STATE.currentProfile.id}`);
      const equippedBadge = equippedBadgeId ? CONQUISTAS_CATALOGO.find(c => c.id === equippedBadgeId) : null;
      if (equippedBadge) {
        headerProfileName.innerHTML = equippedBadge.imagem
          ? `${escapeHtmlAch(STATE.currentProfile.name)} <img src="${equippedBadge.imagem}" class="header-equipped-badge" title="Insígnia: ${escapeHtmlAch(equippedBadge.nome)}">`
          : `${escapeHtmlAch(STATE.currentProfile.name)} <span class="header-equipped-badge header-equipped-badge-emblem" title="Insígnia: ${escapeHtmlAch(equippedBadge.nome)}">${obterSvgEmblema(equippedBadge)}</span>`;
      } else {
        headerProfileName.textContent = STATE.currentProfile.name;
      }
    }

    let dropdownListHtml = '';
    Object.keys(STATE.allProfiles).forEach(id => {
      if (id !== STATE.currentProfile.id) {
        const p = STATE.allProfiles[id];
        dropdownListHtml += `
          <button class="dropdown-profile-item" data-id="${id}">
            <img src="${p.avatar || PRESET_AVATARS[0].url}" alt="${p.name}">
            <span>${p.name}</span>
          </button>
        `;
      }
    });

    DOM.profileDropdownList.innerHTML = dropdownListHtml;

    DOM.profileDropdownList.querySelectorAll('.dropdown-profile-item').forEach(item => {
      item.onclick = () => {
        const id = item.dataset.id;
        attemptSelectProfile(id);
      };
    });
  }

  // ---------- PIN Modal Logic ----------
  function openPinModal(profileId) {
    if (document.activeElement && document.activeElement.blur) {
      document.activeElement.blur();
    }
    STATE.pinTargetProfileId = profileId;
    STATE.pinAccumulator = '';
    updatePinDisplay();
    DOM.pinModal.classList.add('active');
  }

  function closePinModal() {
    DOM.pinModal.classList.remove('active');
    STATE.pinTargetProfileId = null;
    STATE.pinAccumulator = '';
  }

  function handlePinInput(digit) {
    if (STATE.pinAccumulator.length < 4) {
      STATE.pinAccumulator += digit;
      updatePinDisplay();

      if (STATE.pinAccumulator.length === 4) {
        const profile = STATE.allProfiles[STATE.pinTargetProfileId];
        if (String(profile.pin) === String(STATE.pinAccumulator)) {
          const pid = STATE.pinTargetProfileId;
          closePinModal();
          selectProfile(pid);
        } else {
          showToast("PIN incorreto. Tente novamente.", "error");
          STATE.pinAccumulator = '';
          setTimeout(() => updatePinDisplay(), 300);
        }
      }
    }
  }

  function handlePinBackspace() {
    if (STATE.pinAccumulator.length > 0) {
      STATE.pinAccumulator = STATE.pinAccumulator.slice(0, -1);
      updatePinDisplay();
    }
  }

  function handlePinClear() {
    STATE.pinAccumulator = '';
    updatePinDisplay();
  }

  function updatePinDisplay() {
    const dots = DOM.pinModal.querySelectorAll('.pin-dot');
    dots.forEach((dot, index) => {
      dot.classList.toggle('filled', index < STATE.pinAccumulator.length);
    });
  }

  // ---------- Profile Management (Add/Edit/Delete) ----------
  let editingProfileId = null;

  function openProfileEditModal(profileId = null) {
    editingProfileId = profileId;
    
    if (profileId) {
      const p = STATE.allProfiles[profileId];
      DOM.profileEditModal.querySelector('#profile-edit-title').textContent = "Editar Perfil";
      DOM.editProfileName.value = p.name;
      DOM.editProfilePin.value = p.pin || '';
      STATE.selectedAvatarUrl = p.avatar || PRESET_AVATARS[0].url;
      DOM.btnProfileDelete.style.display = 'inline-flex';
    } else {
      DOM.profileEditModal.querySelector('#profile-edit-title').textContent = "Adicionar Perfil";
      DOM.editProfileName.value = '';
      DOM.editProfilePin.value = '';
      
      const usedAvatars = Object.values(STATE.allProfiles).map(p => p.avatar);
      const unusedPreset = PRESET_AVATARS.find(a => !usedAvatars.includes(a.url)) || PRESET_AVATARS[0];
      STATE.selectedAvatarUrl = unusedPreset.url;
      
      DOM.btnProfileDelete.style.display = 'none';
    }
    
    DOM.editProfileAvatarImg.src = STATE.selectedAvatarUrl;
    DOM.profileEditModal.classList.add('active');
  }

  function closeProfileEditModal() {
    DOM.profileEditModal.classList.remove('active');
    editingProfileId = null;
  }

  async function saveProfileData() {
    const name = DOM.editProfileName.value.trim();
    const pin = DOM.editProfilePin.value.trim();
    const avatar = STATE.selectedAvatarUrl;

    if (!name) {
      showToast("Por favor, digite um nome para o perfil.", "error");
      return;
    }

    if (pin && (pin.length !== 4 || isNaN(pin))) {
      showToast("O PIN deve conter exatamente 4 números.", "error");
      return;
    }

    if (!STATE.currentUser) return;

    if (!editingProfileId && Object.keys(STATE.allProfiles).length >= 5) {
      showToast("Limite máximo de 5 perfis atingido.", "error");
      return;
    }

    try {
      showToast("Salvando perfil...", "info");
      const targetId = editingProfileId || `profile_${Date.now()}`;
      const existingData = editingProfileId ? (STATE.allProfiles[editingProfileId] || {}) : {};
      
      const profileData = {
        name: name,
        avatar: avatar,
        pin: pin || null,
        favorites: existingData.favorites || null,
        in_progress: existingData.in_progress || null
      };

      await set(ref(db, `users/${STATE.currentUser.uid}/profiles/${targetId}`), profileData);
      
      showToast("Perfil salvo com sucesso!", "success");
      closeProfileEditModal();
      
      await loadProfilesFromDatabase();
      
      if (STATE.currentProfile && STATE.currentProfile.id === targetId) {
        STATE.currentProfile = { id: targetId, ...profileData };
        localStorage.setItem('darkflix_active_profile_id', targetId);
        updateHeaderProfileMenu();
      }

      renderProfilesPage();
    } catch (err) {
      console.error("Error saving profile:", err);
      showToast("Erro ao salvar perfil. Tente novamente.", "error");
    }
  }

  function confirmarCustomizado(mensagem, titulo = "Confirmar Ação") {
    return new Promise((resolve) => {
      const oldModal = document.getElementById('modal-confirmacao-custom');
      if (oldModal) oldModal.remove();

      const modal = document.createElement('div');
      modal.id = 'modal-confirmacao-custom';
      modal.className = 'modal-backdrop active';
      modal.style.zIndex = '999999';

      modal.innerHTML = `
        <div class="pin-container" style="box-shadow: var(--shadow-lg); background: #12121a; border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 30px 28px; text-align: center; position: relative; max-width: 400px; width: 90%; transform: scale(0.9); transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);">
          <button class="pin-close" id="btn-confirm-custom-close" style="position: absolute; right: 15px; top: 15px; background: none; border: none; color: var(--text-muted); font-size: 1.2rem; cursor: pointer; transition: color 0.2s;">✕</button>
          
          <div style="margin: 10px auto 20px; width: 64px; height: 64px; background: rgba(229, 9, 20, 0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(229, 9, 20, 0.2);">
            <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#e50914" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </div>
          
          <h2 style="font-size: 1.25rem; margin-bottom: 12px; font-weight: 700; color: var(--text-primary); font-family: 'Montserrat', sans-serif;">${titulo}</h2>
          <p style="font-size: 0.88rem; color: var(--text-secondary); margin-bottom: 28px; line-height: 1.6; font-family: 'Montserrat', sans-serif; max-width: 320px; margin-left: auto; margin-right: auto;">
            ${mensagem}
          </p>
          
          <div style="display: flex; gap: 12px; width: 100%;">
            <button id="btn-confirm-custom-cancel" class="btn btn-secondary" style="flex: 1; padding: 12px; font-size: 0.85rem; font-weight: 700; font-family: 'Montserrat', sans-serif; border-radius: var(--radius-sm);">
              Cancelar
            </button>
            <button id="btn-confirm-custom-confirm" class="btn btn-primary" style="flex: 1; padding: 12px; font-size: 0.85rem; font-weight: 700; font-family: 'Montserrat', sans-serif; border-radius: var(--radius-sm); background: var(--accent);">
              Confirmar
            </button>
          </div>
        </div>
      `;

      document.body.appendChild(modal);
      document.body.style.overflow = 'hidden';

      setTimeout(() => {
        const container = modal.querySelector('.pin-container');
        if (container) container.style.transform = 'scale(1)';
      }, 50);

      const fecharModal = (result) => {
        const container = modal.querySelector('.pin-container');
        if (container) container.style.transform = 'scale(0.9)';
        modal.classList.remove('active');
        setTimeout(() => {
          modal.remove();
          document.body.style.overflow = '';
          resolve(result);
        }, 200);
      };

      modal.querySelector('#btn-confirm-custom-confirm').onclick = () => fecharModal(true);
      modal.querySelector('#btn-confirm-custom-cancel').onclick = () => fecharModal(false);
      modal.querySelector('#btn-confirm-custom-close').onclick = () => fecharModal(false);
      
      modal.onclick = (e) => {
        if (e.target === modal) fecharModal(false);
      };
    });
  }

  async function deleteProfileData() {
    if (!editingProfileId) return;

    const confirmado = await confirmarCustomizado(
      `Tem certeza que deseja excluir o perfil "${STATE.allProfiles[editingProfileId].name}"? Todo o histórico e favoritos deste perfil serão perdidos.`,
      "Excluir Perfil"
    );
    if (!confirmado) return;

    try {
      showToast("Excluindo perfil...", "info");
      await remove(ref(db, `users/${STATE.currentUser.uid}/profiles/${editingProfileId}`));
      showToast("Perfil excluído.", "success");
      
      closeProfileEditModal();
      
      if (STATE.currentProfile && STATE.currentProfile.id === editingProfileId) {
        STATE.currentProfile = null;
        localStorage.removeItem('darkflix_active_profile_id');
      }

      await loadProfilesFromDatabase();
      renderProfilesPage();
    } catch (err) {
      console.error("Error deleting profile:", err);
      showToast("Erro ao excluir perfil.", "error");
    }
  }

  // ---------- Avatar Picker ----------
  function openAvatarPicker() {
    let sectionsHtml = '';
    
    // Add dynamic categories
    AVATAR_CATEGORIES.forEach(cat => {
      let itemsHtml = '';
      cat.avatars.forEach(a => {
        const isActive = STATE.selectedAvatarUrl === a.url ? ' active' : '';
        itemsHtml += `
          <div class="avatar-pick-item${isActive}" data-url="${a.url}">
            <img src="${a.url}" alt="${a.name}">
          </div>
        `;
      });
      sectionsHtml += `
        <div class="avatar-picker-group">
          <h3>${cat.title}</h3>
          <div class="avatar-picker-grid">
            ${itemsHtml}
          </div>
        </div>
      `;
    });



    DOM.avatarPickerSectionsContainer.innerHTML = sectionsHtml;

    DOM.avatarPickerModal.querySelectorAll('.avatar-pick-item').forEach(item => {
      item.onclick = () => {
        STATE.selectedAvatarUrl = item.dataset.url;
        DOM.editProfileAvatarImg.src = STATE.selectedAvatarUrl;
        closeAvatarPicker();
      };
    });

    DOM.avatarPickerModal.classList.add('active');
  }

  function closeAvatarPicker() {
    DOM.avatarPickerModal.classList.remove('active');
  }

  // ---------- Authentication Logic ----------
  function setAuthMode(mode) {
    STATE.authMode = mode;
    const passwordGroup = DOM.authPassword ? DOM.authPassword.closest('.input-group') : null;
    const authExtraOptions = document.getElementById('auth-extra-options');
    
    if (mode === 'login') {
      DOM.authTitle.textContent = "Entrar";
      DOM.btnAuthSubmit.textContent = "Entrar";
      DOM.authSwitchText.textContent = "Novo por aqui?";
      DOM.btnAuthSwitch.textContent = "Criar conta";
      
      if (passwordGroup) {
        passwordGroup.style.display = 'block';
        DOM.authPassword.setAttribute('required', 'required');
      }
      
      if (DOM.authConfirmGroup) {
        DOM.authConfirmGroup.style.display = 'none';
        DOM.authConfirmPassword.removeAttribute('required');
        DOM.authConfirmPassword.value = '';
      }
      
      if (authExtraOptions) authExtraOptions.style.display = 'flex';
      
    } else if (mode === 'signup') {
      DOM.authTitle.textContent = "Criar Conta";
      DOM.btnAuthSubmit.textContent = "Criar Conta";
      DOM.authSwitchText.textContent = "Já tem uma conta?";
      DOM.btnAuthSwitch.textContent = "Entrar agora.";
      
      if (passwordGroup) {
        passwordGroup.style.display = 'block';
        DOM.authPassword.setAttribute('required', 'required');
      }
      
      if (DOM.authConfirmGroup) {
        DOM.authConfirmGroup.style.display = 'block';
        DOM.authConfirmPassword.setAttribute('required', 'required');
      }
      
      if (authExtraOptions) authExtraOptions.style.display = 'none';
      
    } else if (mode === 'forgot') {
      DOM.authTitle.textContent = "Recuperar Senha";
      DOM.btnAuthSubmit.textContent = "Enviar Link de Recuperação";
      DOM.authSwitchText.textContent = "Lembrou da senha?";
      DOM.btnAuthSwitch.textContent = "Voltar ao login";
      
      if (passwordGroup) {
        passwordGroup.style.display = 'none';
        DOM.authPassword.removeAttribute('required');
        DOM.authPassword.value = '';
      }
      
      if (DOM.authConfirmGroup) {
        DOM.authConfirmGroup.style.display = 'none';
        DOM.authConfirmPassword.removeAttribute('required');
        DOM.authConfirmPassword.value = '';
      }
      
      if (authExtraOptions) authExtraOptions.style.display = 'none';
    }
  }

  function switchAuthMode() {
    if (STATE.authMode === 'login') {
      setAuthMode('signup');
    } else {
      setAuthMode('login');
    }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    const email = DOM.authEmail.value.trim();

    if (!email) {
      showToast("Preencha o campo de email.", "error");
      return;
    }

    if (STATE.authMode === 'forgot') {
      try {
        showToast("Enviando email de recuperação...", "info");
        await sendPasswordResetEmail(auth, email);
        showToast("Email de recuperação enviado! Verifique sua caixa de entrada.", "success");
        setAuthMode('login');
      } catch (err) {
        console.error("Forgot password error:", err);
        let errorMsg = "Erro ao enviar email de recuperação.";
        if (err.code === 'auth/user-not-found') {
          errorMsg = "Nenhum usuário cadastrado com este email.";
        } else if (err.code === 'auth/invalid-email') {
          errorMsg = "Email inválido.";
        }
        showToast(errorMsg, "error");
      }
      return;
    }

    const password = DOM.authPassword.value;
    if (!password) {
      showToast("Preencha o campo de senha.", "error");
      return;
    }

    // Validate password confirmation on signup
    if (STATE.authMode === 'signup') {
      const confirmPassword = DOM.authConfirmPassword ? DOM.authConfirmPassword.value : '';
      if (password !== confirmPassword) {
        showToast("As senhas não coincidem.", "error");
        return;
      }
    }

    try {
      if (STATE.authMode === 'login') {
        showToast("Entrando...", "info");
        await signInWithEmailAndPassword(auth, email, password);
        showToast("Logado com sucesso!", "success");
      } else {
        showToast("Criando conta...", "info");
        await createUserWithEmailAndPassword(auth, email, password);
        showToast("Conta criada com sucesso!", "success");
      }
    } catch (err) {
      console.error("Auth error:", err);
      let errorMsg = "Ocorreu um erro na autenticação.";
      if (err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        errorMsg = "Email ou senha incorretos.";
      } else if (err.code === 'auth/email-already-in-use') {
        errorMsg = "Este email já está em uso.";
      } else if (err.code === 'auth/invalid-email') {
        errorMsg = "Email inválido.";
      } else if (err.code === 'auth/weak-password') {
        errorMsg = "A senha deve conter no mínimo 6 caracteres.";
      }
      showToast(errorMsg, "error");
    }
  }

  async function handleLogout() {
    try {
      showToast("Saindo...", "info");
      pararHeartbeatSessao();
      
      // Remover ouvinte de sessão forçada antes de fazer logout
      if (activeSessionListenerRef) {
        activeSessionListenerRef();
        activeSessionListenerRef = null;
      }
      
      if (STATE.currentUser) {
        const sid = localStorage.getItem('darkflix_session_id');
        if (sid) {
          try {
            const sessionRef = ref(db, `users/${STATE.currentUser.uid}/sessions/${sid}`);
            await remove(sessionRef);
          } catch (e) {
            console.warn("Erro ao remover sessão do usuário no banco:", e);
          }
          
          try {
            const onlineRef = ref(db, `stats/online_sessions/${sid}`);
            await remove(onlineRef);
          } catch (e) {
            console.warn("Erro ao remover sessão online no banco:", e);
          }
        }
      }
    } catch (err) {
      console.error("Erro durante a limpeza pré-logout:", err);
    } finally {
      try {
        await signOut(auth);
      } catch (authErr) {
        console.error("Erro ao deslogar do Firebase Auth:", authErr);
      }
      localStorage.removeItem('darkflix_active_profile_id');
      localStorage.removeItem('darkflix_session_id');
      localStorage.removeItem('darkflix_device_nickname');
      localStorage.removeItem('darkflix_pending_room_code');
      showToast("Desconectado.", "success");
    }
  }


  // ============================================================
  // Gerenciamento de Acesso & Aparelhos (Netflix-Style)
  // ============================================================

  // Mascara o email para exibição segura (ex: ind***5@gmail.com)
  function mascararEmail(email) {
    if (!email) return '***@***';
    const [local, domain] = email.split('@');
    if (local.length <= 2) return local[0] + '***@' + domain;
    return local[0] + local[1] + '***' + local[local.length - 1] + '@' + domain;
  }

  // Modal que exige verificação por email antes de permitir criar o PIN
  function mostrarModalVerificacaoEmail() {
    return new Promise((resolve) => {
      const oldModal = document.getElementById('modal-verificacao-email-pin');
      if (oldModal) oldModal.remove();

      const email = STATE.currentUser ? STATE.currentUser.email : '';
      const emailMasked = mascararEmail(email);

      const modal = document.createElement('div');
      modal.id = 'modal-verificacao-email-pin';
      modal.className = 'modal-backdrop active';
      modal.style.zIndex = '99999';

      modal.innerHTML = `
        <div class="pin-container" style="box-shadow: var(--shadow-lg); background: #12121a; border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 30px 28px; text-align: center; position: relative; max-width: 380px; width: 90%;">
          <button class="pin-close" id="btn-cancelar-verificacao-email" style="position: absolute; right: 15px; top: 15px; background: none; border: none; color: var(--text-muted); font-size: 1.2rem; cursor: pointer; transition: color 0.2s;">✕</button>
          
          <div style="margin: 10px auto 20px; width: 64px; height: 64px; background: rgba(229, 9, 20, 0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(229, 9, 20, 0.2);">
            <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#e50914" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
            </svg>
          </div>
          
          <h2 style="font-size: 1.25rem; margin-bottom: 8px; font-weight: 700; color: var(--text-primary); font-family: 'Montserrat', sans-serif;">Verificação do Dono</h2>
          <p style="font-size: 0.82rem; color: var(--text-secondary); margin-bottom: 22px; line-height: 1.6; font-family: 'Montserrat', sans-serif; max-width: 300px; margin-left: auto; margin-right: auto;">
            Para proteger sua conta, é necessário confirmar que você é o <strong style="color: var(--text-primary);">dono deste email</strong> antes de criar o PIN de segurança dos aparelhos.
          </p>
          
          <div style="background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: var(--radius-sm); padding: 12px 16px; margin-bottom: 24px; display: flex; align-items: center; gap: 10px; justify-content: center;">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
            <span style="font-size: 0.88rem; color: var(--text-primary); font-weight: 600; font-family: 'Montserrat', sans-serif;">${emailMasked}</span>
          </div>
          
          <button id="btn-enviar-verificacao-email" style="width: 100%; padding: 13px 20px; background: var(--accent); color: white; border: none; border-radius: var(--radius-sm); font-size: 0.9rem; font-weight: 700; cursor: pointer; font-family: 'Montserrat', sans-serif; transition: all 0.2s ease; letter-spacing: 0.3px;">
            Enviar Link de Verificação
          </button>
          
          <p style="font-size: 0.72rem; color: var(--text-muted); margin-top: 16px; line-height: 1.5; font-family: 'Montserrat', sans-serif;">
            Um link será enviado para o seu email.<br>Clique nele para criar seu PIN de aparelhos.
          </p>
        </div>
      `;

      document.body.appendChild(modal);
      document.body.style.overflow = 'hidden';

      const sendBtn = modal.querySelector('#btn-enviar-verificacao-email');
      sendBtn.onclick = () => {
        modal.remove();
        document.body.style.overflow = '';
        resolve({ action: 'send' });
      };
      sendBtn.onmouseenter = () => { sendBtn.style.background = '#c40812'; sendBtn.style.transform = 'scale(1.02)'; };
      sendBtn.onmouseleave = () => { sendBtn.style.background = ''; sendBtn.style.transform = 'scale(1)'; };

      const cancelBtn = modal.querySelector('#btn-cancelar-verificacao-email');
      cancelBtn.onclick = () => {
        modal.remove();
        document.body.style.overflow = '';
        resolve({ action: 'cancel' });
      };
      cancelBtn.onmouseenter = () => cancelBtn.style.color = 'var(--text-primary)';
      cancelBtn.onmouseleave = () => cancelBtn.style.color = 'var(--text-muted)';
    });
  }
  
  async function verificarAcessoAparelhos() {
    if (!STATE.currentUser) return false;

    try {
      const pinRef = ref(db, `users/${STATE.currentUser.uid}/devices_pin`);
      const snap = await get(pinRef);
      const pinSalvo = snap.val();

      if (!pinSalvo) {
        // PIN não existe — exigir verificação por email antes de criar
        // Isso impede que alguém que pegou a conta emprestada crie o PIN primeiro
        const res = await mostrarModalVerificacaoEmail();
        if (res.action === 'send') {
          await iniciarRedefinicaoPin();
        }
        return false;
      } else {
        let tentarNovamente = true;
        while (tentarNovamente) {
          const res = await mostrarModalPinDono(false);
          if (res.action === 'submit' && res.pin) {
            if (String(res.pin) === String(pinSalvo)) {
              return true;
            } else {
              showToast("PIN incorreto! Tente novamente.", "error");
            }
          } else if (res.action === 'forgot') {
            await iniciarRedefinicaoPin();
            tentarNovamente = false;
            return false;
          } else {
            tentarNovamente = false;
            return false;
          }
        }
      }
    } catch (err) {
      console.error("Erro ao verificar acesso aos aparelhos:", err);
      showToast("Erro de conexão com o banco de dados.", "error");
      return false;
    }
  }

  function mostrarModalPinDono(isCreation = false) {
    return new Promise((resolve) => {
      const oldModal = document.getElementById('modal-confirmar-pin-dono');
      if (oldModal) oldModal.remove();

      const modal = document.createElement('div');
      modal.id = 'modal-confirmar-pin-dono';
      modal.className = 'modal-backdrop active';
      modal.style.zIndex = '99999';

      const title = isCreation ? "Criar PIN de Aparelhos" : "Acesso Protegido";
      const subtitle = isCreation 
        ? "Defina um PIN de 4 dígitos para proteger o gerenciamento de Acesso e Aparelhos." 
        : "Insira o PIN de aparelhos do dono para gerenciar os dispositivos.";

      modal.innerHTML = `
        <div class="pin-container" style="box-shadow: var(--shadow-lg); background: #12121a; border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 30px; text-align: center; position: relative;">
          <button class="pin-close" id="btn-cancelar-pin-dono" style="position: absolute; right: 15px; top: 15px; background: none; border: none; color: var(--text-muted); font-size: 1.2rem; cursor: pointer;">✕</button>
          <h2 class="pin-title" style="font-size: 1.3rem; margin-bottom: 8px; font-weight: 700; color: var(--text-primary); font-family: 'Montserrat', sans-serif;">${title}</h2>
          <p class="pin-subtitle" style="font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 24px; line-height: 1.5; font-family: 'Montserrat', sans-serif; max-width: 280px; margin-left: auto; margin-right: auto;">${subtitle}</p>
          
          <div class="pin-display" id="pin-display-dono" style="display: flex; justify-content: center; gap: 15px; margin-bottom: 25px;">
            <div class="pin-dot" style="width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-radius: 50%; transition: all 0.2s ease;"></div>
            <div class="pin-dot" style="width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-radius: 50%; transition: all 0.2s ease;"></div>
            <div class="pin-dot" style="width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-radius: 50%; transition: all 0.2s ease;"></div>
            <div class="pin-dot" style="width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3); border-radius: 50%; transition: all 0.2s ease;"></div>
          </div>

          <div class="pin-keyboard" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; max-width: 220px; margin: 0 auto;">
            <button class="pin-key" data-key="1" style="height: 50px; width: 50px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); color: white; font-size: 1.2rem; cursor: pointer; transition: background 0.15s ease;">1</button>
            <button class="pin-key" data-key="2" style="height: 50px; width: 50px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); color: white; font-size: 1.2rem; cursor: pointer; transition: background 0.15s ease;">2</button>
            <button class="pin-key" data-key="3" style="height: 50px; width: 50px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); color: white; font-size: 1.2rem; cursor: pointer; transition: background 0.15s ease;">3</button>
            <button class="pin-key" data-key="4" style="height: 50px; width: 50px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); color: white; font-size: 1.2rem; cursor: pointer; transition: background 0.15s ease;">4</button>
            <button class="pin-key" data-key="5" style="height: 50px; width: 50px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); color: white; font-size: 1.2rem; cursor: pointer; transition: background 0.15s ease;">5</button>
            <button class="pin-key" data-key="6" style="height: 50px; width: 50px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); color: white; font-size: 1.2rem; cursor: pointer; transition: background 0.15s ease;">6</button>
            <button class="pin-key" data-key="7" style="height: 50px; width: 50px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); color: white; font-size: 1.2rem; cursor: pointer; transition: background 0.15s ease;">7</button>
            <button class="pin-key" data-key="8" style="height: 50px; width: 50px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); color: white; font-size: 1.2rem; cursor: pointer; transition: background 0.15s ease;">8</button>
            <button class="pin-key" data-key="9" style="height: 50px; width: 50px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); color: white; font-size: 1.2rem; cursor: pointer; transition: background 0.15s ease;">9</button>
            <button class="pin-key btn-clear" id="btn-clear-pin-dono" style="height: 50px; width: 50px; border-radius: 50%; border: none; background: transparent; color: var(--text-muted); font-size: 0.72rem; font-weight: 600; cursor: pointer;">Limpar</button>
            <button class="pin-key" data-key="0" style="height: 50px; width: 50px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); color: white; font-size: 1.2rem; cursor: pointer; transition: background 0.15s ease;">0</button>
            <button class="pin-key btn-backspace" id="btn-backspace-pin-dono" style="height: 50px; width: 50px; border-radius: 50%; border: none; background: transparent; color: var(--text-muted); font-size: 1.1rem; cursor: pointer;">⌫</button>
          </div>

          ${!isCreation ? `
            <div style="margin-top: 24px; text-align: center; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 16px;">
              <button id="btn-esqueci-pin-dono" style="background: none; border: none; color: var(--accent); cursor: pointer; font-size: 0.8rem; font-weight: 700; font-family: 'Montserrat', sans-serif; transition: opacity 0.2s ease;">Esqueci meu PIN</button>
            </div>
          ` : ''}
        </div>
      `;

      document.body.appendChild(modal);
      document.body.style.overflow = 'hidden';

      let pinAccumulator = '';

      const updatePinDisplayDono = () => {
        const dots = modal.querySelectorAll('#pin-display-dono .pin-dot');
        dots.forEach((dot, index) => {
          if (index < pinAccumulator.length) {
            dot.style.background = 'var(--accent)';
            dot.style.borderColor = 'var(--accent)';
            dot.style.transform = 'scale(1.2)';
          } else {
            dot.style.background = 'transparent';
            dot.style.borderColor = 'rgba(255,255,255,0.3)';
            dot.style.transform = 'scale(1)';
          }
        });
      };

      const cleanupDonoModal = () => {
        window.removeEventListener('keydown', keydownHandlerDono);
        modal.remove();
        document.body.style.overflow = '';
      };

      const keydownHandlerDono = (e) => {
        if (!document.body.contains(modal)) {
          window.removeEventListener('keydown', keydownHandlerDono);
          return;
        }
        if (/^[0-9]$/.test(e.key)) {
          e.preventDefault();
          handleKeyInput(e.key);
          const btn = modal.querySelector(`.pin-key[data-key="${e.key}"]`);
          if (btn) {
            btn.style.background = 'rgba(255, 255, 255, 0.2)';
            setTimeout(() => { if (btn) btn.style.background = 'rgba(255, 255, 255, 0.03)'; }, 120);
          }
        } else if (e.key === 'Backspace') {
          e.preventDefault();
          if (pinAccumulator.length > 0) {
            pinAccumulator = pinAccumulator.slice(0, -1);
            updatePinDisplayDono();
          }
        } else if (e.key === 'Delete') {
          e.preventDefault();
          pinAccumulator = '';
          updatePinDisplayDono();
        } else if (e.key === 'Escape') {
          cleanupDonoModal();
          resolve({ action: 'cancel' });
        }
      };
      window.addEventListener('keydown', keydownHandlerDono);

      const handleKeyInput = async (digit) => {
        if (pinAccumulator.length < 4) {
          pinAccumulator += digit;
          updatePinDisplayDono();

          if (pinAccumulator.length === 4) {
            setTimeout(() => {
              cleanupDonoModal();
              resolve({ action: 'submit', pin: pinAccumulator });
            }, 250);
          }
        }
      };

      modal.querySelectorAll('.pin-key[data-key]').forEach(btn => {
        btn.onclick = () => handleKeyInput(btn.dataset.key);
        // Add hover feedbacks in JS
        btn.onmouseenter = () => btn.style.background = 'rgba(255, 255, 255, 0.08)';
        btn.onmouseleave = () => btn.style.background = 'rgba(255, 255, 255, 0.03)';
      });

      modal.querySelector('#btn-clear-pin-dono').onclick = () => {
        pinAccumulator = '';
        updatePinDisplayDono();
      };

      modal.querySelector('#btn-backspace-pin-dono').onclick = () => {
        if (pinAccumulator.length > 0) {
          pinAccumulator = pinAccumulator.slice(0, -1);
          updatePinDisplayDono();
        }
      };

      modal.querySelector('#btn-cancelar-pin-dono').onclick = () => {
        cleanupDonoModal();
        resolve({ action: 'cancel' });
      };

      if (!isCreation) {
        const forgetBtn = modal.querySelector('#btn-esqueci-pin-dono');
        forgetBtn.onclick = () => {
          cleanupDonoModal();
          resolve({ action: 'forgot' });
        };
        forgetBtn.onmouseenter = () => forgetBtn.style.opacity = '0.8';
        forgetBtn.onmouseleave = () => forgetBtn.style.opacity = '1';
      }
    });
  }

  function mostrarModalErroFirebase(titulo, subtitulo, etapas) {
    const oldModal = document.getElementById('modal-erro-firebase');
    if (oldModal) oldModal.remove();

    const modal = document.createElement('div');
    modal.id = 'modal-erro-firebase';
    modal.className = 'modal-backdrop active';
    modal.style.zIndex = '999999';

    const etapasHtml = etapas.map(etapa => `
      <li style="text-align: left; font-size: 0.8rem; color: var(--text-secondary); margin-bottom: 8px; line-height: 1.4; font-family: 'Montserrat', sans-serif;">
        ${etapa}
      </li>
    `).join('');

    modal.innerHTML = `
      <div class="pin-container" style="box-shadow: var(--shadow-lg); background: #12121a; border: 1px solid var(--border); border-radius: var(--radius-lg); padding: 30px; text-align: center; position: relative; max-width: 420px; width: 90%;">
        <button class="pin-close" id="btn-fechar-erro-firebase" style="position: absolute; right: 15px; top: 15px; background: none; border: none; color: var(--text-muted); font-size: 1.2rem; cursor: pointer; transition: color 0.2s;">✕</button>
        
        <div style="margin: 10px auto 20px; width: 64px; height: 64px; background: rgba(229, 9, 20, 0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; border: 1px solid rgba(229, 9, 20, 0.2);">
          <svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#e50914" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="10"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </div>

        <h2 style="font-size: 1.25rem; margin-bottom: 8px; font-weight: 700; color: var(--text-primary); font-family: 'Montserrat', sans-serif; text-transform: uppercase; letter-spacing: 0.5px;">${titulo}</h2>
        <p style="font-size: 0.82rem; color: var(--text-muted); margin-bottom: 20px; line-height: 1.5; font-family: 'Montserrat', sans-serif; max-width: 320px; margin-left: auto; margin-right: auto;">
          ${subtitulo}
        </p>

        <div style="background: rgba(255,255,255,0.02); border: 1px solid rgba(255,255,255,0.06); border-radius: var(--radius-sm); padding: 15px 18px; margin-bottom: 24px;">
          <h3 style="font-size: 0.85rem; color: var(--text-primary); margin-bottom: 12px; font-weight: 700; text-align: left; font-family: 'Montserrat', sans-serif; display: flex; align-items: center; gap: 8px; margin-top: 0;">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
            Como configurar no Firebase:
          </h3>
          <ol style="margin: 0; padding-left: 18px;">
            ${etapasHtml}
          </ol>
        </div>

        <button id="btn-entendido-erro-firebase" style="width: 100%; padding: 12px 20px; background: var(--accent); color: white; border: none; border-radius: var(--radius-sm); font-size: 0.88rem; font-weight: 700; cursor: pointer; font-family: 'Montserrat', sans-serif; transition: all 0.2s ease;">
          Entendido, vou configurar!
        </button>
      </div>
    `;

    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';

    const fechar = () => {
      modal.remove();
      document.body.style.overflow = '';
    };

    modal.querySelector('#btn-fechar-erro-firebase').onclick = fechar;
    modal.querySelector('#btn-entendido-erro-firebase').onclick = fechar;

    const btn = modal.querySelector('#btn-entendido-erro-firebase');
    btn.onmouseenter = () => btn.style.background = '#c40812';
    btn.onmouseleave = () => btn.style.background = '';
  }

  async function iniciarRedefinicaoPin() {
    if (!STATE.currentUser) return;
    const email = STATE.currentUser.email;

    const actionCodeSettings = {
      url: window.location.href.split('?')[0],
      handleCodeInApp: true
    };

    try {
      showToast("Enviando link de redefinição para o seu e-mail...", "info");
      localStorage.setItem('darkflix_emailForSignIn', email);
      await sendSignInLinkToEmail(auth, email, actionCodeSettings);
      showToast("Link de redefinição enviado! Verifique seu e-mail.", "success");
    } catch (err) {
      console.error("Erro ao enviar link de redefinição de PIN:", err);
      
      let msg = "Erro ao enviar e-mail de redefinição.";
      if (err.code === 'auth/operation-not-allowed') {
        msg = "Login por link de e-mail desativado.";
        mostrarModalErroFirebase(
          "Configuração Pendente",
          "O provedor 'Link de e-mail (login sem senha)' está desativado no Firebase Console. Para que o PIN de aparelhos funcione, ative-o nas configurações.",
          [
            "Acesse o <strong>Firebase Console</strong> do seu projeto.",
            "No menu esquerdo, vá em <strong>Build > Authentication > Sign-in method</strong>.",
            "Clique no provedor <strong>E-mail/Senha</strong>.",
            "Ative a opção <strong>Link do e-mail (login sem senha)</strong>.",
            "Clique em <strong>Salvar</strong> e tente enviar novamente!"
          ]
        );
      } else if (err.code === 'auth/unauthorized-domain' || err.code === 'auth/unauthorized-continue-uri') {
        msg = "Domínio atual não autorizado no Firebase.";
        mostrarModalErroFirebase(
          "Domínio Não Autorizado",
          `O domínio atual <strong>${window.location.hostname}</strong> precisa de autorização no Firebase para poder enviar e-mails de autenticação.`,
          [
            "Acesse o <strong>Firebase Console</strong> do seu projeto.",
            "No menu esquerdo, vá em <strong>Build > Authentication > Configurações</strong> (ou Settings).",
            "Acesse a aba <strong>Domínios autorizados</strong> (Authorized domains).",
            `Clique em <strong>'Adicionar domínio'</strong> e adicione o domínio atual: <strong style="color:var(--accent)">${window.location.hostname}</strong> (se for localhost, adicione apenas <code>localhost</code>).`,
            "Salve e tente enviar novamente!"
          ]
        );
      } else {
        msg = `Erro: ${err.message || err.code || err}`;
        mostrarModalErroFirebase(
          "Erro ao Enviar E-mail",
          `O Firebase retornou um erro ao tentar enviar o link para seu e-mail:`,
          [
            `Código do erro: <strong>${err.code || 'Desconhecido'}</strong>`,
            `Mensagem: <code>${err.message || err}</code>`,
            "Verifique se as credenciais do seu Firebase no arquivo <code>app.js</code> estão totalmente corretas."
          ]
        );
      }

      showToast(msg, "error");
    }
  }

  async function verificarLinkRedefinicaoPin() {
    if (isSignInWithEmailLink(auth, window.location.href)) {
      let email = localStorage.getItem('darkflix_emailForSignIn');
      if (!email) {
        email = prompt('Por segurança, confirme seu e-mail para redefinir o PIN de Aparelhos:');
      }

      if (email) {
        try {
          showToast("Confirmando autorização...", "info");
          await signInWithEmailLink(auth, email.trim(), window.location.href);
          localStorage.removeItem('darkflix_emailForSignIn');
          showToast("Identidade confirmada com sucesso!", "success");
          
          const res = await mostrarModalPinDono(true);
          if (res.action === 'submit' && res.pin) {
            const pinRef = ref(db, `users/${STATE.currentUser.uid}/devices_pin`);
            await set(pinRef, res.pin);
            showToast("PIN de aparelhos criado com sucesso! Redirecionando...", "success");
            // Navegar automaticamente para a página de aparelhos após criar o PIN
            setTimeout(() => navigateTo('devices'), 800);
          }
        } catch (err) {
          console.error("Erro ao validar link de e-mail:", err);
          showToast("Link de verificação inválido ou expirado.", "error");
        }
      }
      
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }
  
  // Função para mapear User Agent em informações legíveis
  function obterInformacoesAparelho() {
    const ua = navigator.userAgent;
    let os = "Outro";
    let device = "Computador";
    let icon = "💻";

    // Detectar Sistema Operacional primeiro
    if (/Windows/i.test(ua)) {
      os = "Windows";
    } else if (/Macintosh/i.test(ua)) {
      // iPadOS 13+ reporta Macintosh por padrão para desktop requests. 
      // Podemos verificar maxTouchPoints para diferenciar iPad de macOS.
      if (navigator.maxTouchPoints && navigator.maxTouchPoints > 1) {
        os = "iOS";
        device = "Tablet";
        icon = "📟";
      } else {
        os = "macOS";
      }
    } else if (/Android/i.test(ua)) {
      os = "Android";
      if (/Mobile/i.test(ua)) {
        device = "Celular";
        icon = "📱";
      } else {
        device = "Tablet";
        icon = "📟";
      }
    } else if (/iPhone|iPod/i.test(ua)) {
      os = "iOS";
      device = "Celular";
      icon = "📱";
    } else if (/iPad/i.test(ua)) {
      os = "iOS";
      device = "Tablet";
      icon = "📟";
    } else if (/Linux/i.test(ua)) {
      os = "Linux";
    }

    // Detectar Smart TVs e Consoles
    if (/SmartTV|Tizen|Web0S|Roku|Vizio|AppleTV|GoogleTV|CastTV/i.test(ua)) {
      device = "Smart TV";
      icon = "📺";
      if (/Tizen/i.test(ua)) os = "Tizen OS";
      else if (/Web0S/i.test(ua)) os = "webOS";
      else if (/Roku/i.test(ua)) os = "Roku OS";
      else if (/AppleTV/i.test(ua)) os = "tvOS";
      else if (/Android/i.test(ua)) os = "Android TV";
    } else if (/Xbox|PlayStation|Nintendo/i.test(ua)) {
      device = "Console";
      icon = "🎮";
      if (/Xbox/i.test(ua)) os = "Xbox OS";
      else if (/PlayStation/i.test(ua)) os = "PlayStation OS";
      else if (/Nintendo/i.test(ua)) os = "Nintendo OS";
    }

    // Detectar Navegador
    let browser = "Navegador";
    if (/Chrome/i.test(ua) && !/Edg/i.test(ua) && !/OPR/i.test(ua)) {
      browser = "Chrome";
    } else if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) {
      browser = "Safari";
    } else if (/Firefox/i.test(ua)) {
      browser = "Firefox";
    } else if (/Edg/i.test(ua)) {
      browser = "Edge";
    } else if (/OPR/i.test(ua) || /Opera/i.test(ua)) {
      browser = "Opera";
    }

    return { os, device, browser, icon };
  }

  // Função auxiliar para formatar a descrição do aparelho de forma amigável
  function formatarDescricaoDispositivo(devInfo) {
    const device = devInfo.device || "Aparelho";
    const os = devInfo.os || "Desconhecido";
    const browser = devInfo.browser || "Navegador";
    
    if (device === "Computador") {
      return `Computador — ${browser} em ${os}`;
    } else {
      return `${device} ${os} — ${browser}`;
    }
  }

  // Heartbeat para manter o status "Online agora" atualizado a cada 60 segundos
  let sessionHeartbeatInterval = null;
  function iniciarHeartbeatSessao() {
    if (sessionHeartbeatInterval) clearInterval(sessionHeartbeatInterval);
    
    sessionHeartbeatInterval = setInterval(async () => {
      if (STATE.currentUser && document.visibilityState === 'visible') {
        try {
          await registrarSessaoAtiva();
        } catch (e) {
          console.warn("Erro no heartbeat da sessão:", e);
        }
      }
    }, 60000);
  }

  function pararHeartbeatSessao() {
    if (sessionHeartbeatInterval) {
      clearInterval(sessionHeartbeatInterval);
      sessionHeartbeatInterval = null;
    }
  }

  // Obter ou gerar identificador único de sessão
  function obterSessionId() {
    let sid = localStorage.getItem('darkflix_session_id');
    if (!sid) {
      sid = 'session_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now().toString(36);
      localStorage.setItem('darkflix_session_id', sid);
    }
    return sid;
  }

  // Verifica se o usuário está ativamente assistindo a um conteúdo no momento
  function usuarioEstaAssistindo() {
    const isPageVisible = document.visibilityState === 'visible';
    const isPipActive = !!(document.pictureInPictureElement || window.activeCinemaPipWindow);
    
    // Se a aba/navegador não estiver visível e também não estiver em modo PiP, não está assistindo
    if (!isPageVisible && !isPipActive) {
      return false;
    }

    // Caso 1: Modo Cinema ativo com algum filme/série sendo reproduzido
    if (DOM.cinemaMode && DOM.cinemaMode.classList.contains('active') && STATE.currentWatchItem) {
      return true;
    }

    // Caso 2: Canal ativo na página de canais
    if (STATE.currentPage === 'canais' && STATE.activeCanalId) {
      // Se for Clappr (não-YouTube), podemos verificar se está pausado
      if (canalPlayer && canalPlayer.options && canalPlayer.options.source) {
        try {
          if (typeof canalPlayer.isPlaying === 'function' && !canalPlayer.isPlaying()) {
            return false;
          }
        } catch (e) {}
      }
      return true;
    }

    return false;
  }

  // Registrar/Atualizar sessão ativa no Firebase Realtime Database
  async function registrarSessaoAtiva() {
    if (!STATE.currentUser) return;
    
    // Verificar se o dispositivo foi banido
    const isBanned = await verificarDispositivoBanido();
    if (isBanned) return;

    // Verificar se a assinatura expirou
    if (STATE.currentUser.email && STATE.currentUser.email.toLowerCase() !== 'indiocrys15@gmail.com') {
      const subRef = ref(db, `users/${STATE.currentUser.uid}/subscription`);
      const snap = await get(subRef);
      let isExpired = true;
      if (snap.exists()) {
        const sub = snap.val();
        if (sub && sub.expiresAt && Date.now() < sub.expiresAt) {
          isExpired = false;
          STATE.subscription = sub;
        }
      }
      if (isExpired) {
        pararHeartbeatSessao();
        if (STATE.currentPage !== 'activation') {
          showToast("⚠️ Sua assinatura expirou. Ative uma nova key.", "error");
          navigateTo('activation');
        }
        STATE.subscription = null;
        // Limpar sessões online do aparelho
        const currentSid = obterSessionId();
        if (currentSid) {
          try {
            await remove(ref(db, `stats/online_sessions/${currentSid}`));
          } catch (err) {}
        }
        return;
      }
    }
    
    let sid = localStorage.getItem('darkflix_session_id');
    const info = obterInformacoesAparelho();
    let userSessions = null;

    // Buscar todas as sessões para limpeza de registros muito antigos (inativos há mais de 7 dias)
    try {
      const sessionsRef = ref(db, `users/${STATE.currentUser.uid}/sessions`);
      const snapshot = await get(sessionsRef);
      if (snapshot.exists()) {
        userSessions = snapshot.val();
      }
    } catch (e) {
      console.warn("Erro ao buscar sessões para verificação:", e);
    }
    
    // Se ainda não tiver sid, gerar um novo
    if (!sid) {
      sid = 'session_' + Math.random().toString(36).substring(2, 15) + '_' + Date.now().toString(36);
      localStorage.setItem('darkflix_session_id', sid);
    }

    // Limpar sessões inativas há mais de 7 dias
    if (userSessions) {
      try {
        const cleanupPromises = [];
        const seteDias = 7 * 24 * 60 * 60 * 1000;
        const agora = Date.now();
        Object.keys(userSessions).forEach(key => {
          const sess = userSessions[key];
          if (sess && sess.lastActive && (agora - sess.lastActive > seteDias)) {
            cleanupPromises.push(remove(ref(db, `users/${STATE.currentUser.uid}/sessions/${key}`)));
            cleanupPromises.push(remove(ref(db, `stats/online_sessions/${key}`)));
          }
        });
        if (cleanupPromises.length > 0) {
          await Promise.all(cleanupPromises);
        }
      } catch (err) {
        console.warn("Erro ao limpar sessões inativas antigas:", err);
      }
    }
    
    // Obter apelido local do aparelho, se houver
    const localNickname = localStorage.getItem('darkflix_device_nickname') || "";
    
    let currentlyWatching = null;
    if (usuarioEstaAssistindo()) {
      if (DOM.cinemaMode.classList.contains('active') && STATE.currentWatchItem) {
        currentlyWatching = {
          title: STATE.currentWatchItem.title,
          type: STATE.currentWatchItem.type,
          id: STATE.currentWatchItem.id,
          season: STATE.currentWatchItem.season || null,
          episode: STATE.currentWatchItem.episode || null,
          timestamp: Date.now()
        };
      } else if (STATE.currentPage === 'canais' && STATE.activeCanalId) {
        const activeCanal = listaCanais.find(c => c.id === STATE.activeCanalId);
        if (activeCanal) {
          currentlyWatching = {
            title: activeCanal.nome,
            type: 'canal',
            id: activeCanal.id,
            timestamp: Date.now()
          };
        }
      }
    }

    const sessionData = {
      id: sid,
      deviceInfo: {
        ...info,
        nickname: localNickname
      },
      lastActive: Date.now(),
      profileName: STATE.currentProfile ? STATE.currentProfile.name : "Escolha de Perfil",
      profileAvatar: STATE.currentProfile ? (STATE.currentProfile.avatar || PRESET_AVATARS[0].url) : "",
      currentlyWatching: currentlyWatching,
      revoked: false
    };

    try {
      const sessionRef = ref(db, `users/${STATE.currentUser.uid}/sessions/${sid}`);
      await set(sessionRef, sessionData);

      // Agendar remoção do status "assistindo" no Firebase caso a aba/conexão caia
      const currentlyWatchingRef = ref(db, `users/${STATE.currentUser.uid}/sessions/${sid}/currentlyWatching`);
      await onDisconnect(currentlyWatchingRef).remove();

      // Atualizar status online global
      const onlineRef = ref(db, `stats/online_sessions/${sid}`);
      await set(onlineRef, {
        uid: STATE.currentUser.uid,
        lastActive: Date.now(),
        deviceInfo: {
          device: info.device,
          os: info.os,
          browser: info.browser,
          nickname: localNickname
        },
        profileName: STATE.currentProfile ? STATE.currentProfile.name : "Escolha de Perfil",
        profileAvatar: STATE.currentProfile ? (STATE.currentProfile.avatar || PRESET_AVATARS[0].url) : "",
        currentlyWatching: currentlyWatching
      });

      // Atualizar aparelho único com informações recentes do usuário
      const uniqueDeviceRef = ref(db, `stats/unique_devices/${sid}`);
      const uniqueUpdates = {
        lastActive: Date.now(),
        uid: STATE.currentUser.uid,
        profileName: STATE.currentProfile ? STATE.currentProfile.name : "Escolha de Perfil",
        profileAvatar: STATE.currentProfile ? (STATE.currentProfile.avatar || PRESET_AVATARS[0].url) : "",
        deviceInfo: {
          device: info.device,
          os: info.os,
          browser: info.browser,
          nickname: localNickname
        }
      };
      // Se ainda não estiver marcado localmente como registrado, adiciona firstSeen
      if (!localStorage.getItem('darkflix_device_registered')) {
        uniqueUpdates.firstSeen = Date.now();
        localStorage.setItem('darkflix_device_registered', 'true');
      }
      await update(uniqueDeviceRef, uniqueUpdates).catch(err => console.warn("Erro ao atualizar aparelho único:", err));

      // Se tiver assinatura ativa, manter o nó stats/active_subscriptions sincronizado com a sessão atual
      if (STATE.subscription && STATE.currentUser && STATE.currentUser.email.toLowerCase() !== 'indiocrys15@gmail.com') {
        const activeSubRef = ref(db, `stats/active_subscriptions/${STATE.currentUser.uid}`);
        await update(activeSubRef, {
          deviceInfo: {
            device: info.device,
            os: info.os,
            browser: info.browser,
            nickname: localNickname
          },
          profileName: STATE.currentProfile ? STATE.currentProfile.name : "Escolha de Perfil",
          profileAvatar: STATE.currentProfile ? (STATE.currentProfile.avatar || PRESET_AVATARS[0].url) : "",
          sid: sid,
          lastActive: Date.now()
        }).catch(err => console.warn("Erro ao sincronizar assinatura ativa:", err));
      }

      // Registrar o onDisconnect apenas uma vez por carregamento de página
      if (!STATE.onlineOnDisconnectSet) {
        onDisconnect(onlineRef).remove().then(() => {
          STATE.onlineOnDisconnectSet = true;
        }).catch(err => console.warn("Erro ao agendar onDisconnect online_sessions:", err));
      }
    } catch (e) {
      console.warn("Erro ao salvar sessão ativa:", e);
    }
  }

  // Listener para logout forçado caso a sessão seja excluída ou revogada
  let activeSessionListenerRef = null;
  
  function iniciarOuvinteSessaoForcada() {
    if (!STATE.currentUser) return;
    
    const sid = obterSessionId();
    const sessionRef = ref(db, `users/${STATE.currentUser.uid}/sessions/${sid}`);
    
    // Remover ouvinte anterior para evitar duplicações
    if (activeSessionListenerRef) {
      activeSessionListenerRef();
      activeSessionListenerRef = null;
    }

    activeSessionListenerRef = onValue(sessionRef, (snap) => {
      const data = snap.val();
      // Se a sessão foi marcada como revogada ou excluída do banco
      if (data && data.revoked === true) {
        showToast("⚠️ Este aparelho foi desconectado pelo administrador da conta.", "error");
        
        // Finalizar ouvinte
        if (activeSessionListenerRef) {
          activeSessionListenerRef();
          activeSessionListenerRef = null;
        }
        
        // Executar Logout
        handleLogout();
      }
    });
  }

  // Carregar e renderizar a página de Acesso e Aparelhos
  function renderizarPaginaAparelhos() {
    const listContainer = document.getElementById('devices-list-container');
    if (!listContainer || !STATE.currentUser) return;

    // Remover ouvinte de aparelhos anterior para evitar duplicações
    if (STATE.devicesListenerRef) {
      STATE.devicesListenerRef();
      STATE.devicesListenerRef = null;
    }

    listContainer.innerHTML = `
      <div style="text-align: center; padding: 30px; color: var(--text-secondary);">
        <div style="margin: 0 auto 12px; width: 24px; height: 24px; border: 2px solid var(--accent-soft); border-top-color: var(--accent); border-radius: 50%; animation: spin 0.8s linear infinite;"></div>
        Buscando dispositivos conectados...
      </div>
    `;

    // Carregar apelido do aparelho atual no input
    const nicknameInput = document.getElementById('current-device-name-input');
    if (nicknameInput) {
      nicknameInput.value = localStorage.getItem('darkflix_device_nickname') || "";
    }

    try {
      const sessionsRef = ref(db, `users/${STATE.currentUser.uid}/sessions`);
      
      STATE.devicesListenerRef = onValue(sessionsRef, (snapshot) => {
        if (!listContainer || STATE.currentPage !== 'devices') {
          // Se saiu da página, parar de ouvir
          if (STATE.devicesListenerRef) {
            STATE.devicesListenerRef();
            STATE.devicesListenerRef = null;
          }
          return;
        }

        if (!snapshot.exists()) {
          listContainer.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-muted);">Nenhum dispositivo registrado.</div>`;
          return;
        }

        const sessions = snapshot.val();
        const currentSid = obterSessionId();
        let html = '';

        Object.keys(sessions).forEach(sid => {
          const sess = sessions[sid];
          // Se por algum motivo o registro estiver vazio ou revogado, ignorar
          if (!sess || sess.revoked === true) return;

          const isCurrent = sid === currentSid;
          const devInfo = sess.deviceInfo || {};
          const isOnline = Date.now() - (sess.lastActive || 0) < 120000; // Últimos 2 minutos
          
          const deviceTitle = devInfo.nickname ? devInfo.nickname : devInfo.device;
          const deviceSub = devInfo.nickname ? `${devInfo.device} • ${devInfo.os}` : devInfo.os;

          const avatarHTML = sess.profileAvatar 
            ? `<div style="display:flex; align-items:center; gap:8px;">
                 <img src="${sess.profileAvatar}" style="width:20px; height:20px; border-radius:var(--radius-xs); object-fit:cover;">
                 <span style="font-size:0.82rem; color:var(--text-secondary);">
                   <strong>${sess.profileName}</strong> <span style="opacity:0.6;">(Última sessão)</span>
                 </span>
               </div>`
            : `<div style="display:flex; align-items:center; gap:8px;">
                 <span style="font-size:0.82rem; color:var(--text-muted);">Sem perfil ativo</span>
               </div>`;

          let watchingHTML = '';
          if (sess.currentlyWatching) {
            const w = sess.currentlyWatching;
            const label = w.type === 'canal' ? '📺 Assistindo Canal ao Vivo:' : '🎬 Assistindo agora:';
            watchingHTML = `
              <div class="device-watching-badge" style="display:flex; align-items:center; gap:8px; background:rgba(229, 9, 20, 0.08); border:1px dashed rgba(229,9,20,0.3); border-radius:var(--radius-sm); padding:8px 12px; margin-top:4px;">
                <span style="font-size:0.6rem; animation: pulse 1.5s infinite;">🔴</span>
                <div style="display:flex; flex-direction:column; gap:2px; min-width:0;">
                  <span style="font-size:0.72rem; text-transform:uppercase; letter-spacing:0.5px; color:var(--accent); font-weight:700;">
                    ${label}
                  </span>
                  <span style="font-size:0.82rem; font-weight:600; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${w.title}">
                    ${w.title}
                  </span>
                </div>
              </div>
            `;
          }

          const activeStatusHTML = isOnline 
            ? `<span class="device-badge-active" style="color:#22c55e; font-weight:700; font-size:0.8rem; display:inline-flex; align-items:center; gap:6px;">
                 <span style="display:inline-block; width:8px; height:8px; background:#22c55e; border-radius:50%; animation:pulse 1.5s infinite;"></span>
                 Online agora
               </span>`
            : `<span style="font-size:0.8rem; color:var(--text-muted); display:inline-flex; align-items:center; gap:4px;">
                 🕒 ${new Date(sess.lastActive).toLocaleString('pt-BR')}
               </span>`;

          html += `
            <div class="device-item-card${isCurrent ? ' current' : ''}">
              
              <!-- Card Header: Device Name & Sign Out Action -->
              <div style="display:flex; align-items:center; justify-content:space-between; width:100%; border-bottom: 1px solid rgba(255,255,255,0.06); padding-bottom:14px;">
                <div style="display:flex; align-items:center; gap:12px; min-width:0;">
                  <div class="device-icon-box">
                    ${devInfo.icon || '💻'}
                  </div>
                  <div style="min-width:0;">
                    <h4 style="margin:0; font-size:1.05rem; font-weight:700; color:var(--text-primary); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${deviceTitle}">
                      ${deviceTitle}
                    </h4>
                    <p style="margin:2px 0 0 0; font-size:0.75rem; color:var(--text-muted); text-transform:uppercase; letter-spacing:0.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;" title="${deviceSub} — ${devInfo.browser || 'Navegador'}">
                      ${deviceSub} — ${devInfo.browser || 'Navegador'}
                    </p>
                  </div>
                </div>
                
                <div>
                  ${isCurrent 
                    ? `<button class="btn-device-logout" style="opacity: 0.6; cursor: not-allowed; padding: 6px 14px; font-size: 0.78rem;" disabled>Atual</button>`
                    : `<button class="btn-device-logout btn-action-revoke" data-session-id="${sid}" style="padding: 6px 14px; font-size: 0.78rem; border-color: rgba(255,255,255,0.15); background: transparent;">Sair</button>`
                  }
                </div>
              </div>

              <!-- Card Body: User Profile, Currently Watching & Timestamp/Online info -->
              <div style="display:flex; flex-direction:column; gap:8px;">
                ${avatarHTML}
                ${watchingHTML}
                <div style="margin-top:4px; display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:8px;">
                  ${activeStatusHTML}
                  ${isCurrent ? '<span class="device-badge-current" style="margin-left:auto;">Este Aparelho</span>' : ''}
                </div>
              </div>
              
            </div>
          `;
        });

        listContainer.innerHTML = html || `<div style="text-align:center; padding:20px; color:var(--text-muted);">Nenhum dispositivo ativo.</div>`;

        // Bind botão de revogar (Sair)
        listContainer.querySelectorAll('.btn-action-revoke').forEach(btn => {
          btn.onclick = async () => {
            const sidToRevoke = btn.dataset.sessionId;
            const confirmado = await confirmarCustomizado(
              "Tem certeza que deseja desconectar este dispositivo remotamente? A conta sairá instantaneamente no aparelho dele.",
              "Desconectar Aparelho"
            );
            if (confirmado) {
              showToast("Desconectando aparelho...", "info");
              try {
                // Marcar como revogada no Firebase
                await update(ref(db, `users/${STATE.currentUser.uid}/sessions/${sidToRevoke}`), { revoked: true });
                showToast("Aparelho desconectado com sucesso!", "success");
              } catch (err) {
                console.error("Erro ao revogar sessão:", err);
                showToast("Erro ao desconectar aparelho.", "error");
              }
            }
          };
        });
      }, (e) => {
        console.error("Erro ao carregar aparelhos em tempo real:", e);
        listContainer.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-muted);">Erro ao carregar dispositivos.</div>`;
      });
    } catch (e) {
      console.error("Erro ao carregar aparelhos:", e);
      listContainer.innerHTML = `<div style="text-align:center; padding:20px; color:var(--text-muted);">Erro ao carregar dispositivos.</div>`;
    }
  }

  // ---------- Firebase Auth State Listener ----------
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      // Verificar se o dispositivo foi banido antes de prosseguir
      const isBanned = await verificarDispositivoBanido();
      if (isBanned) return;

      STATE.currentUser = user;

      // Verificar assinatura do usuário
      const subValida = await verificarAssinaturaUsuario(user);
      if (!subValida) return;

      await loadProfilesFromDatabase();

      // Verificar se o usuário retornou de um link de verificação de email (criação/redefinição de PIN)
      await verificarLinkRedefinicaoPin();
      
      // Registrar sessão, ouvinte de logout forçado e heartbeat em background para acelerar inicialização
      await registrarSessaoAtiva();
      iniciarOuvinteSessaoForcada();
      iniciarHeartbeatSessao();

      // Controlar exibição do botão Admin (Perfil do Site) no menu
      const adminLink = document.getElementById('nav-admin');
      if (adminLink) {
        if (user.email && user.email.toLowerCase() === 'indiocrys15@gmail.com') {
          adminLink.style.display = 'inline-flex';
        } else {
          adminLink.style.display = 'none';
        }
      }

      // Incrementar visitas no Firebase Realtime Database
      let hasIncremented = sessionStorage.getItem('visited_cine_session');
      if (!hasIncremented) {
        const visitsRef = ref(db, 'stats/visitors');
        get(visitsRef).then((snap) => {
          let val = snap.val() || 0;
          set(visitsRef, val + 1);
          sessionStorage.setItem('visited_cine_session', 'true');
        }).catch(err => console.error("Erro ao registrar visita:", err));
      }

      // Registrar aparelho único no Firebase se ainda não estiver registrado localmente
      let isDeviceRegistered = localStorage.getItem('darkflix_device_registered');
      if (!isDeviceRegistered) {
        const sid = obterSessionId();
        const uniqueDeviceRef = ref(db, `stats/unique_devices/${sid}`);
        set(uniqueDeviceRef, {
          firstSeen: Date.now(),
          deviceInfo: obterInformacoesAparelho()
        }).then(() => {
          localStorage.setItem('darkflix_device_registered', 'true');
        }).catch(err => console.error("Erro ao registrar aparelho único:", err));
      }

      // Escutar alterações de canais em manutenção em tempo real
      const maintRef = ref(db, 'stats/maintenance_channels');
      onValue(maintRef, (snap) => {
        STATE.maintenanceChannels = snap.val() || {};
        // Se a página de canais estiver ativa, re-renderizar para atualizar visualmente
        if (STATE.currentPage === 'canais') {
          renderCanaisPage();
        }
        // Se a página de admin estiver ativa, atualizar painel
        if (STATE.currentPage === 'admin') {
          renderAdminDashboard();
        }
      });

      // Escutar alterações de canais ocultos em tempo real
      const hiddenRef = ref(db, 'stats/hidden_channels');
      onValue(hiddenRef, (snap) => {
        STATE.hiddenChannels = snap.val() || {};
        // Se a página de canais estiver ativa, re-renderizar para atualizar visualmente
        if (STATE.currentPage === 'canais') {
          renderCanaisPage();
        }
        // Se a página de admin estiver ativa, atualizar painel
        if (STATE.currentPage === 'admin') {
          renderAdminDashboard();
        }
      });
      
      const savedProfileId = localStorage.getItem('darkflix_active_profile_id');
      if (savedProfileId && STATE.allProfiles[savedProfileId]) {
        await selectProfile(savedProfileId);
      } else {
        navigateTo('profiles');
      }
    } else {
      STATE.currentUser = null;
      STATE.currentProfile = null;
      STATE.allProfiles = {};
      STATE.favorites = [];
      STATE.inProgress = [];
      pararHeartbeatSessao();
      
      const adminLink = document.getElementById('nav-admin');
      if (adminLink) adminLink.style.display = 'none';

      DOM.headerProfileWrapper.style.display = 'none';
      setAuthMode('login');
      navigateTo('auth');
    }
  });

  // ========== Tema Especial Ano Novo 2027 (Auto-removido em 02/01/2027) ==========
  function isNewYear2027Active(now = new Date()) {
    return now.getFullYear() === 2027 && now.getMonth() === 0 && now.getDate() === 1;
  }

  function disableNewYear2027Theme() {
    document.body.classList.remove('newyear-2027');
    const sparkles = document.getElementById('newyear-sparkles');
    if (sparkles) sparkles.innerHTML = '';
    const banner = document.getElementById('newyear-banner');
    if (banner) banner.classList.add('dismissed');
  }

  function initNewYear2027Theme() {
    const now = new Date();
    if (!isNewYear2027Active(now)) {
      disableNewYear2027Theme();
      return;
    }

    document.body.classList.add('newyear-2027');

    const banner = document.getElementById('newyear-banner');
    const closeBtn = document.getElementById('newyear-banner-close');
    if (banner && sessionStorage.getItem('darkflix_ny2027_dismissed') === '1') {
      banner.classList.add('dismissed');
    }
    if (closeBtn && banner) {
      closeBtn.addEventListener('click', () => {
        banner.classList.add('dismissed');
        sessionStorage.setItem('darkflix_ny2027_dismissed', '1');
      });
    }

    const sparkles = document.getElementById('newyear-sparkles');
    if (sparkles && sparkles.childElementCount === 0) {
      const count = 18;
      for (let i = 0; i < count; i++) {
        const dot = document.createElement('span');
        dot.className = 'newyear-sparkle';
        const size = 3 + (i % 4) * 1.5;
        dot.style.width = `${size}px`;
        dot.style.height = `${size}px`;
        dot.style.left = `${(i * 5.6 + (i % 3) * 1.7) % 98}%`;
        dot.style.animationDuration = `${7 + (i % 5) * 1.8}s`;
        dot.style.animationDelay = `${-(i * 0.9)}s`;
        sparkles.appendChild(dot);
      }
    }

    // Remover automaticamente à meia-noite de 02/01/2027 mesmo com a aba aberta
    const expiresAt = new Date(2027, 0, 2, 0, 0, 0, 0).getTime();
    const msUntilExpire = expiresAt - now.getTime();
    if (msUntilExpire > 0 && msUntilExpire <= 86400000) {
      setTimeout(disableNewYear2027Theme, msUntilExpire + 250);
    }
  }

  // Run initial setup on load
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', () => {
      initNewYear2027Theme();
      initApp();
    });
  } else {
    initNewYear2027Theme();
    initApp();
  }
