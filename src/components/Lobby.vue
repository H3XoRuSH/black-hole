<template>
  <div class="lobby">
    <header>
      <img src="/arcade-token.svg" width="58" height="58" alt="Gab's Arcade" />
      <div>
        <p>Game lobby</p>
        <h1>{{ gameName }}</h1>
      </div>
      <router-link v-if="roomKey" to="/menu" class="leave">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
          <path d="M10 4H3v16h7m5-14 6 6-6 6m6-6H8"/>
        </svg>
        {{ isHost ? 'Close room' : 'Leave room' }}
      </router-link>
    </header>

    <div v-if="roomKey" class="room">
      <section class="invite">
        <GameArt :id="gameId" />
        <div v-if="gameId !== 'infinite-word-chain'" class="share">
          <h2>Room code</h2>
          <div class="code-row">
            <button @click="copyRoomKey" :aria-label="'Copy room code ' + roomKey" class="copy">
              <strong>{{ roomKey }}</strong>
              <span aria-live="polite">
                <svg v-if="!copied" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
                  <path d="M9 9h12v12H9zM5 15H3V3h12v2"/>
                </svg>
                {{ copied ? 'Copied!' : 'Copy' }}
              </span>
            </button>
            <!-- Show QR Code Button -->
            <button
              @click="openQRModal"
              class="qr bg-white dark:bg-neo-card-bg text-neo-text flex items-center justify-center rounded-none flex-shrink-0 cursor-pointer"
              title="Show QR Code"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
              </svg>
            </button>
          </div>
        </div>
      </section>

      <section class="setup">
        <!-- Connection Status Banner -->
        <div
          v-if="connectionStatus"
           class="w-full mb-4 bg-neo-secondary/20 neo-border-2 text-neo-text rounded-none p-3 text-xs sm:text-sm font-bold flex items-center justify-center space-x-2"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <span>{{ connectionStatus }}</span>
        </div>
        <h2>Players <span>{{ players.length }} / {{ maxPlayers }}</span></h2>
        <div class="space-y-3 max-h-72 overflow-y-auto players-scroll" aria-live="polite">
            <!-- Dynamic Players List -->
            <div
              v-for="p in players"
              :key="p.player"
              class="flex items-center justify-between p-2.5 sm:p-3 bg-white dark:bg-neo-card-bg neo-border-2 rounded-none text-neo-text mb-2.5"
            >
              <div class="flex items-center space-x-3 min-w-0 flex-1">
                <div
                  class="slot rounded-none flex items-center justify-center font-black text-sm flex-shrink-0 border-2 border-black text-black"
                  :class="p.player === 1 ? 'bg-neo-secondary' : 'bg-neo-accent'"
                >
                  P{{ p.player }}
                </div>
                <div class="min-w-0 flex-1">
                  <div class="flex items-center space-x-1.5">
                    <template v-if="p.id === socket?.id && editingName">
                      <input
                        v-model="newName"
                        @keyup.enter="submitRename"
                        @blur="submitRename"
                        @keyup.escape="cancelRename"
                        ref="nameInput"
                        aria-label="Player name"
                        class="text-sm font-bold bg-white dark:bg-neo-card-bg neo-border-2 rounded-none px-2 py-1 min-w-0 w-full text-black dark:text-white"
                        maxlength="10"
                        autofocus
                      />
                    </template>
                    <template v-else-if="p.isAI">
                      <p class="font-bold text-neo-text truncate">
                        Computer
                      </p>
                    </template>
                    <template v-else>
                      <p class="font-bold text-neo-text truncate">
                        {{ p.name || (p.player === 1 ? 'Host' : `Player ${p.player}`) }}
                      </p>
                      <button
                        v-if="p.id === socket?.id"
                        @click="startEditing"
                        class="p-1 text-neo-text/60 hover:text-neo-accent transition-colors cursor-pointer flex-shrink-0"
                        title="Change name"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                      </button>
                    </template>
                  </div>
                  <p v-if="p.player === 1 || p.id === socket?.id" class="text-xs font-bold opacity-70">
                    {{ p.player === 1 ? (p.id === socket?.id ? 'Host (you)' : 'Host') : 'You' }}
                  </p>
                </div>
               </div>
               <div>
                 <template v-if="p.isAI">
                   <div v-if="isHost" class="flex items-center space-x-1.5">
                     <select
                       :value="p.difficulty || 'hard'"
                       @change="changeDifficulty($event)"
                       aria-label="Computer difficulty"
                       class="text-xs font-bold py-1 px-2.5 bg-white dark:bg-neo-card-bg neo-border rounded-none cursor-pointer text-neo-text"
                     >
                       <option value="easy">Easy</option>
                       <option value="medium">Medium</option>
                       <option value="hard">Hard</option>
                     </select>
                     <button
                       @click="removeAIOpponent"
                       class="p-1 text-neo-text/60 hover:text-neo-accent transition-colors cursor-pointer flex-shrink-0"
                       title="Remove computer"
                     >
                       <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                         <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                       </svg>
                     </button>
                   </div>
                   <span
                     v-else
                     class="inline-flex items-center px-2.5 py-0.5 rounded-none text-xs font-black uppercase tracking-wider neo-border-2"
                     :class="{
                       'bg-cyan-400 text-black': p.difficulty === 'easy',
                       'bg-yellow-400 text-black': p.difficulty === 'medium',
                       'bg-red-400 text-white': p.difficulty === 'hard' || !p.difficulty
                     }"
                   >
                     {{ p.difficulty || 'hard' }}
                   </span>
                 </template>
                 <template v-else>
                   <span
                     v-if="p.ready"
                     class="inline-flex items-center px-2.5 py-0.5 rounded-none text-xs font-black bg-emerald-500 text-black border-2 border-black"
                   >
                     Ready
                   </span>
                   <span
                     v-else
                     class="inline-flex items-center px-2.5 py-0.5 rounded-none text-xs font-black bg-gray-200 text-black border-2 border-black"
                   >
                     Not Ready
                   </span>
                 </template>
               </div>
             </div>

            <div v-if="players.length < maxPlayers" class="vacancy">
              <span class="slot">?</span>
              <span class="flex items-center gap-1 font-bold">Waiting<WaitingIndicator /></span>
               <div class="ml-auto flex-shrink-0">
                 <button
                   v-if="isHost && players.length === 1 && supportsAI"
                   @click="addAIOpponent('hard')"
                   :disabled="aiPending"
                   class="ai tracking-wider uppercase flex items-center gap-1 disabled:opacity-60 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0"
                 >
                   <template v-if="aiPending">
                     <WaitingIndicator /> <span class="hidden xs:inline">Adding...</span><span class="inline xs:hidden">...</span>
                   </template>
                   <template v-else>
                     <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                       <path fill-rule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clip-rule="evenodd" />
                     </svg>
                     <span>Play vs AI</span>
                   </template>
                 </button>
               </div>
             </div>
          </div>

          <!-- Trivia Options (host only) -->
          <div v-if="gameId === 'trivia' && isHost" class="py-4 border-t-4 border-black space-y-3">
            <div class="flex items-center justify-between">
              <h4 class="text-sm font-black uppercase tracking-wider text-neo-text">Trivia Settings</h4>
              <!-- Tab Controls -->
              <div class="flex border-2 border-black">
                <button
                  type="button"
                  @click="triviaTab = 'ai'; updateTriviaOptions()"
                  class="px-2.5 py-1 text-[10px] sm:text-[11px] font-black uppercase tracking-wider transition-colors cursor-pointer"
                  :class="triviaTab === 'ai' ? 'bg-neo-secondary text-black' : 'bg-white dark:bg-neo-card-bg text-neo-text/60'"
                >
                  ✨ AI Topic
                </button>
                <button
                  type="button"
                  @click="triviaTab = 'curated'; updateTriviaOptions()"
                  :disabled="isGeneratingAiTrivia"
                  class="px-2.5 py-1 text-[10px] sm:text-[11px] font-black uppercase tracking-wider transition-colors border-l-2 border-black cursor-pointer"
                  :class="triviaTab === 'curated' ? 'bg-neo-secondary text-black' : 'bg-white dark:bg-neo-card-bg text-neo-text/60'"
                >
                  📚 Curated
                </button>
              </div>
            </div>

            <!-- TAB 1: AI Custom Topic -->
            <div v-if="triviaTab === 'ai'" class="bg-violet-50 dark:bg-violet-950/40 p-3 border-2 border-black text-left space-y-3">
              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <label class="text-[11px] font-black uppercase tracking-wider text-violet-900 dark:text-violet-200 flex items-center gap-1">
                    <span>Custom Topic Prompt</span>
                  </label>
                  <span class="text-[10px] font-mono font-bold text-gray-500">{{ (customTopic || '').length }}/40</span>
                </div>

                <div class="flex gap-2">
                  <input
                    v-model="customTopic"
                    :disabled="isGeneratingAiTrivia"
                    maxlength="40"
                    @input="updateTriviaOptions"
                    placeholder="e.g. 90s Anime, Video Game Music..."
                    class="flex-1 text-xs font-bold py-2 px-3 neo-input rounded-none bg-white dark:bg-neo-card-bg min-w-0"
                  />
                  <button
                    type="button"
                    @click="generateAiTrivia"
                    :disabled="!customTopic.trim() || isGeneratingAiTrivia"
                    class="px-3 py-2 bg-neo-accent text-white font-black text-xs uppercase neo-btn rounded-none flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0 flex-shrink-0"
                  >
                    <template v-if="isGeneratingAiTrivia">
                      <WaitingIndicator /> <span>Generating</span>
                    </template>
                    <template v-else-if="isAiQuestionsGeneratedForCurrentTopic">
                      <span>Regenerate</span>
                    </template>
                    <template v-else>
                      <span>Generate AI</span>
                    </template>
                  </button>
                </div>
              </div>

              <!-- Status Feedback -->
              <div v-if="isGeneratingAiTrivia" class="text-xs font-bold text-violet-700 dark:text-violet-300 flex items-center gap-1.5 animate-pulse">
                <WaitingIndicator />
                <span>Generating 10 AI questions for "{{ customTopic }}"</span>
              </div>

              <div v-else-if="hasAiTriviaQuestions" class="text-xs font-black text-emerald-800 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 p-2 border border-black flex items-center gap-2">
                <span class="text-base font-black text-emerald-600 dark:text-emerald-400">✓</span>
                <span>10 AI Questions pre-generated for "{{ triviaOptions.customTopic }}"</span>
              </div>

              <div v-else-if="aiTriviaError" class="text-xs font-bold text-red-700 dark:text-red-300 bg-red-100 dark:bg-red-950/60 p-2 border border-black">
                ⚠️ {{ aiTriviaError }} (Will fall back to standard questions)
              </div>
            </div>

            <!-- TAB 2: Curated Category -->
            <div v-else-if="triviaTab === 'curated'" class="p-3 border-2 border-black text-left space-y-3 bg-slate-50 dark:bg-slate-900/40">
              <div class="flex gap-2">
                <div class="flex-1">
                  <label class="text-[10px] font-black uppercase tracking-wider text-neo-text mb-1 block">Category</label>
                  <select
                    v-model="triviaCategory"
                    @change="updateTriviaOptions"
                    class="w-full text-xs font-bold py-2 px-3 neo-input rounded-none cursor-pointer bg-white dark:bg-neo-card-bg"
                  >
                    <option :value="null">Any Category</option>
                    <option v-for="cat in categories" :key="cat.slug" :value="cat.slug">{{ cat.name }}</option>
                  </select>
                </div>
                <div class="flex-1">
                  <label class="text-[10px] font-black uppercase tracking-wider text-neo-text mb-1 block">Difficulty</label>
                  <select
                    v-model="triviaDifficulty"
                    @change="updateTriviaOptions"
                    class="w-full text-xs font-bold py-2 px-3 neo-input rounded-none cursor-pointer bg-white dark:bg-neo-card-bg"
                  >
                    <option value="">Any Difficulty</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <!-- Trivia Options (non-host preview) -->
          <div v-if="gameId === 'trivia' && !isHost && (triviaOptions.customTopic || triviaOptions.isGeneratingAi || hasAiTriviaQuestions)" class="py-3 px-4 border-t-4 border-black bg-violet-50 dark:bg-violet-950/40 font-bold text-xs text-left">
            <div v-if="triviaOptions.isGeneratingAi" class="text-violet-700 dark:text-violet-300 flex items-center gap-1.5 animate-pulse">
              <WaitingIndicator />
              <span>Host is generating AI Trivia questions for "{{ triviaOptions.customTopic }}"</span>
            </div>
            <div v-else-if="hasAiTriviaQuestions" class="text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
              <span>✨ AI Deck Ready:</span>
              <span class="font-black text-black dark:text-white">"{{ triviaOptions.customTopic }}"</span>
            </div>
            <div v-else-if="triviaOptions.customTopic" class="text-violet-900 dark:text-violet-200">
              <span>Topic:</span> <span class="font-black text-black dark:text-white">"{{ triviaOptions.customTopic }}"</span>
            </div>
          </div>

          <!-- Pictionary Options (host only) -->
          <div v-if="gameId === 'pictionary' && isHost" class="py-4 border-t-4 border-black">
            <h4 class="text-sm font-black uppercase tracking-wider text-neo-text mb-3">Game Settings</h4>
            <div class="flex gap-2 mb-2">
              <div class="flex-1">
                <label class="text-[10px] font-black uppercase tracking-wider text-neo-text mb-1 block">Rounds Per Player</label>
                <select
                  v-model="pictionaryRounds"
                  @change="updatePictionaryOptions"
                  class="w-full text-xs font-bold py-2 px-3 neo-input rounded-none cursor-pointer"
                >
                  <option :value="1">1 round</option>
                  <option :value="2">2 rounds</option>
                  <option :value="3">3 rounds</option>
                  <option :value="4">4 rounds</option>
                  <option :value="5">5 rounds</option>
                </select>
              </div>
              <div class="flex-1">
                <label class="text-[10px] font-black uppercase tracking-wider text-neo-text mb-1 block">Round Duration</label>
                <select
                  v-model="pictionaryTimer"
                  @change="updatePictionaryOptions"
                  class="w-full text-xs font-bold py-2 px-3 neo-input rounded-none cursor-pointer"
                >
                  <option :value="30">30 seconds</option>
                  <option :value="60">60 seconds</option>
                  <option :value="90">90 seconds</option>
                  <option :value="120">120 seconds</option>
                  <option :value="180">180 seconds</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Snakes and Ladders Options (host only) -->
          <div v-if="gameId === 'snakes-ladders' && isHost" class="py-4 border-t-4 border-black">
            <h4 class="text-sm font-black uppercase tracking-wider text-neo-text mb-3">Game Settings</h4>
            <div class="flex flex-col gap-3 text-left">
              <div>
                <label class="text-[10px] font-black uppercase tracking-wider text-neo-text mb-1 block">Board Type</label>
                <div class="flex gap-2">
                  <button
                    type="button"
                    @click="snakesLaddersBoardType = 'classic'; updateSnakesLaddersOptions()"
                    class="flex-grow text-xs font-black py-2 px-3 neo-btn rounded-none cursor-pointer"
                    :class="snakesLaddersBoardType === 'classic' ? 'bg-neo-secondary' : 'bg-white dark:bg-neo-card-bg text-neo-text'"
                  >
                    Classic
                  </button>
                  <button
                    type="button"
                    @click="snakesLaddersBoardType = 'random'; updateSnakesLaddersOptions()"
                    class="flex-grow text-xs font-black py-2 px-3 neo-btn rounded-none cursor-pointer"
                    :class="snakesLaddersBoardType === 'random' ? 'bg-neo-secondary' : 'bg-white dark:bg-neo-card-bg text-neo-text'"
                  >
                    Randomized
                  </button>
                </div>
              </div>
              <div v-if="snakesLaddersBoardType === 'random'" class="grid grid-cols-3 gap-2">
                <div>
                  <label class="text-[9px] font-black uppercase tracking-wider text-neo-text mb-1 block">Grid Size</label>
                  <select
                    v-model="snakesLaddersGridSize"
                    @change="updateSnakesLaddersOptions"
                    class="w-full text-xs font-bold py-2 px-3 h-10 neo-input rounded-none cursor-pointer"
                  >
                    <option :value="8">8x8</option>
                    <option :value="10">10x10</option>
                    <option :value="12">12x12</option>
                  </select>
                </div>
                <div>
                  <label class="text-[9px] font-black uppercase tracking-wider text-neo-text mb-1 block">Snakes</label>
                  <input
                    type="number"
                    v-model.number="snakesLaddersSnakes"
                    @change="updateSnakesLaddersOptions"
                    min="1"
                    max="20"
                    class="w-full text-xs font-bold py-2 px-3 h-10 neo-input rounded-none"
                  />
                </div>
                <div>
                  <label class="text-[9px] font-black uppercase tracking-wider text-neo-text mb-1 block">Ladders</label>
                  <input
                    type="number"
                    v-model.number="snakesLaddersLadders"
                    @change="updateSnakesLaddersOptions"
                    min="1"
                    max="20"
                    class="w-full text-xs font-bold py-2 px-3 h-10 neo-input rounded-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Escape Room Options (host only) -->
          <div v-if="gameId === 'escape-room' && isHost" class="py-4 border-t-4 border-black">
            <h4 class="text-sm font-black uppercase tracking-wider text-neo-text mb-3">Escape Room</h4>
            <label class="text-[10px] font-black uppercase tracking-wider text-neo-text mb-1 block">Select Room</label>
            <div class="flex gap-2 mb-3">
              <button
                @click="openEscapeRoomSelector"
                class="flex-1 flex items-center justify-between text-sm font-black py-2 px-3 bg-white dark:bg-neo-card-bg neo-border text-neo-text rounded-none cursor-pointer overflow-hidden min-w-0"
              >
                  <span class="flex items-center gap-3 overflow-hidden h-[22px]">
                    <span class="text-sm leading-none roulette-cell shrink-0" :class="[starColor(cyclingDifficulty || selectedRoomDifficulty), { 'roulette-cycling': diceSpinning }]">{{ roomStars(cyclingDifficulty || selectedRoomDifficulty) }}</span>
                    <span class="roulette-cell truncate min-w-0" :class="{ 'roulette-cycling': diceSpinning }">{{ diceSpinning ? cyclingRoomName || '...' : (selectedRoomName || 'Choose a room...') }}</span>
                  </span>
                <svg class="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M4 8v8m4-8v8m4-8v8m4-8v8" />
                </svg>
              </button>
              <button
                @click="randomEscapeRoom"
                class="w-[42px] h-[42px] bg-white dark:bg-neo-card-bg text-neo-text flex items-center justify-center neo-btn rounded-none flex-shrink-0 cursor-pointer"
                title="Pick a random room"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" :class="{ 'dice-spin': diceSpinning }" @animationend="diceSpinning = false" viewBox="0 0 511.771 511.771" fill="currentColor">
                  <path d="M506.771,100.257c0-4.289-2.415-7.773-5.734-8.942c-1.412-0.804-2.783-1.318-3.998-1.435L253.514-0.314c-1.829-0.914-4.571-0.914-6.4,0L11.09,81.386c-1.733,0.019-3.385,0.451-4.433,1.499c-0.566,0.566-1.126,1.228-1.638,1.943C3.765,86.354,3,88.275,3,90.2v310.857c0,3.657,1.829,7.314,5.486,8.229L246.2,509.857c0.914,0.914,2.743,0.914,3.657,0.914c0.627,0,1.253-0.007,1.88-0.302c0.849-0.261,1.616-0.665,2.198-1.107l245.522-90.934c3.657-0.914,6.4-4.571,6.4-8.229V104.338C506.437,103.194,506.771,101.838,506.771,100.257z M249.857,17.971l219.429,80.457l-219.429,73.143L38.657,90.2L249.857,17.971z M21.286,103.914l219.429,84.114v299.886L21.286,394.657V103.914z M259,487.914V188.943l228.571-76.19v290.133L259,487.914z" stroke="currentColor" stroke-width="15"/>
                  <path d="M450.086,154.2c-10.057,0-17.371,10.057-17.371,21.943c0,11.886,8.229,21.943,17.371,21.943c10.057,0,17.371-10.057,17.371-21.943C467.457,164.257,459.229,154.2,450.086,154.2z"/>
                  <path d="M378.771,263.914c-10.057,0-17.371,10.057-17.371,21.943c0,11.886,8.229,21.943,17.371,21.943c10.057,0,17.371-10.057,17.371-21.943C396.143,273.971,388.829,263.914,378.771,263.914z"/>
                  <path d="M312.943,384.6c-10.057,0-17.371,10.057-17.371,21.943c0,11.886,8.229,21.943,17.371,21.943c10.057,0,17.371-10.057,17.371-21.943C330.314,394.657,322.086,384.6,312.943,384.6z"/>
                  <path d="M189.514,199.914c-10.057,0-17.371,10.057-17.371,21.943c0,11.886,8.229,21.943,17.371,21.943c10.057,0,17.371-10.057,17.371-21.943C206.886,209.971,199.571,200.829,189.514,199.914z"/>
                  <path d="M57.857,145.971c-9.143,0-17.371,10.057-17.371,21.943c0,11.886,8.229,21.943,17.371,21.943c10.057,0,17.371-10.057,17.371-21.943C75.229,155.114,67.914,145.971,57.857,145.971z"/>
                  <path d="M186.771,391.914c-10.057,0-17.371,10.057-17.371,21.943s8.229,21.943,17.371,21.943c10.057,0,17.371-10.057,17.371-21.943C204.143,401.971,196.829,391.914,186.771,391.914z"/>
                  <path d="M57.857,338.886c-10.057,0-17.371,10.057-17.371,21.943c0,11.886,8.229,21.943,17.371,21.943c9.143,0,16.457-10.057,16.457-21.943C74.314,348.943,67,338.886,57.857,338.886z"/>
                  <path d="M271.8,93.857c0-10.057-10.057-17.371-21.943-17.371c-11.886,0-21.943,7.314-21.943,17.371c0,10.057,10.057,17.371,21.943,17.371C261.743,111.229,271.8,103,271.8,93.857z"/>
                </svg>
              </button>
            </div>
          </div>

          <!-- Blazing Eights Options (host only) -->
          <div v-if="gameId === 'blazing-eights' && isHost" class="py-4 border-t-4 border-black">
            <h4 class="text-sm font-black uppercase tracking-wider text-neo-text mb-3">Game Settings</h4>
            <div class="text-left">
              <label class="text-[10px] font-black uppercase tracking-wider text-neo-text mb-1.5 block">Turn Timer</label>
              <div class="flex gap-2">
                <button
                  v-for="opt in ([{ v: 0, label: 'Off' }, { v: 15, label: '15s' }, { v: 30, label: '30s' }] as const)"
                  :key="opt.v"
                  type="button"
                  @click="blazingEightsTimer = opt.v; updateBlazingEightsOptions()"
                  class="flex-1 text-xs font-black py-2 px-2 neo-btn rounded-none cursor-pointer"
                  :class="blazingEightsTimer === opt.v ? 'bg-neo-secondary text-black' : 'bg-white dark:bg-neo-card-bg text-neo-text'"
                >
                  {{ opt.label }}
                </button>
              </div>
              <p class="text-[10px] font-bold text-neo-text/60 mt-1.5">
                {{ blazingEightsTimer === 0 ? 'Relaxed pace — no automatic turn timer.' : `Players draw 1 penalty card if they miss the ${blazingEightsTimer}s limit.` }}
              </p>
            </div>
          </div>

          <!-- Blazing Eights Options (non-host preview) -->
          <div v-if="gameId === 'blazing-eights' && !isHost" class="py-3 border-t-2 border-neo-border text-xs font-bold text-neo-text/75">
            Turn Timer:
            <span class="font-black text-neo-text uppercase">
              {{ initialGameState?.turnTimerSeconds ? `${initialGameState.turnTimerSeconds}s` : 'Off' }}
            </span>
          </div>

          <!-- Jigsaw Options (host only) -->
          <div v-if="gameId === 'jigsaw' && isHost" class="py-4 border-t-4 border-black">
            <h4 class="text-sm font-black uppercase tracking-wider text-neo-text mb-3">Difficulty</h4>
            <div class="flex gap-2">
              <button
                v-for="opt in ([{ v: 4, label: 'Small', sub: '4×4 · 16 pcs' }, { v: 6, label: 'Medium', sub: '6×6 · 36 pcs' }, { v: 8, label: 'Large', sub: '8×8 · 64 pcs' }] as const)"
                :key="opt.v"
                type="button"
                @click="jigsawGridSize = opt.v; updateJigsawOptions()"
                class="flex-1 flex flex-col items-center justify-center text-xs font-black py-2 px-1 neo-btn rounded-none cursor-pointer"
                :class="jigsawGridSize === opt.v ? 'bg-neo-secondary' : 'bg-white dark:bg-neo-card-bg text-neo-text'"
              >
                <span>{{ opt.label }}</span>
                <span class="text-[9px] font-bold opacity-60 mt-0.5">{{ opt.sub }}</span>
              </button>
            </div>
          </div>
        <div class="actions">
          <p v-if="isReady && players.length < minPlayers">Waiting for {{ minPlayers - players.length }} more {{ minPlayers - players.length === 1 ? 'player' : 'players' }}.</p>
          <p v-else-if="isReady && players.some(p => p.id !== socket?.id && !p.ready)">Waiting for everyone to ready up.</p>
          <p v-else-if="isReady && !isHost">Waiting for the host to start.</p>
          <button @click="toggleReady" :aria-pressed="isReady" class="ready">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
              <path :d="isReady ? 'M5 5l14 14M19 5 5 19' : 'M3 12l6 6L21 5'" />
            </svg>
            {{ isReady ? 'Cancel ready' : 'Ready up' }}
          </button>
          <button v-if="isHost" @click="startGame" :disabled="!canStartGame" class="start">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor" aria-hidden="true"><path d="M3 1v16l13-8z"/></svg>
            Start game
          </button>
        </div>
      </section>
    </div>
      <!-- If no room key (e.g. direct url navigation or player disconnected) -->
      <div v-else class="notice text-center p-6">
        <div v-if="connectionStatus" class="mb-6">
          <div class="inline-flex p-3 bg-red-50 dark:bg-red-900/40 text-red-600 dark:text-red-400 rounded-none mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 class="text-lg font-bold text-gray-800 dark:text-gray-100 mb-2">Connection Lost</h3>
          <p class="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">{{ connectionStatus }}</p>
        </div>
        <div v-else class="mb-6">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-12 w-12 mx-auto text-gray-400 dark:text-gray-500 mb-4 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p class="text-sm text-gray-500 dark:text-gray-400">No active game room detected.</p>
        </div>
        <router-link to="/menu" class="inline-block bg-gray-800 hover:bg-gray-900 dark:bg-slate-600 dark:hover:bg-slate-500 text-white font-bold py-2.5 px-6 rounded-none transition-all duration-200 mt-2">
          Back to Main Menu
        </router-link>
      </div>
  </div>

  <!-- Escape Room Selector Modal -->
  <EscapeRoomSelector
    :is-open="isEscapeRoomSelectorOpen"
    :available-rooms="availableEscapeRooms"
    :selected-room-id="selectedEscapeRoom"
    :theme="selectorTheme"
    @close="closeEscapeRoomSelector"
    @select-room="onSelectEscapeRoom"
  />

  <!-- QR Code Modal -->
  <BaseModal
    :is-open="isQRModalOpen"
    title="Scan to Join Game"
    :subtitle="'Room: ' + roomKey"
    max-width="max-w-sm"
    @close="closeQRModal"
  >
    <div class="flex flex-col items-center">
      <div class="bg-white p-3 rounded-none neo-border-2 mb-4 flex items-center justify-center">
        <canvas ref="qrCanvas" class="w-40 h-40 sm:w-52 sm:h-52 max-w-full block mx-auto"></canvas>
      </div>
      <p class="text-xs text-neo-text/70 text-center font-bold leading-relaxed max-w-[260px]">
        Scan this QR code with a friend's phone camera to join this game room instantly.
      </p>
    </div>
  </BaseModal>
</template>

<script lang="ts">
import GameArt from './menu/GameArt.vue';
import { defineComponent, PropType } from 'vue';
import { Socket } from 'socket.io-client';
import WaitingIndicator from './ui/WaitingIndicator.vue';
import BaseModal from './ui/BaseModal.vue';
import EscapeRoomSelector from './games/EscapeRoomSelector.vue';
import gamesData from '../assets/games.json';

const gamePreloaders: Record<string, () => Promise<any>> = {
  'black-hole': () => import('./games/BlackHole.vue'),
  'connect-four': () => import('./games/ConnectFour.vue'),
  'dots-and-boxes': () => import('./games/DotsAndBoxes.vue'),
  'battleship': () => import('./games/Battleship.vue'),
  'checkers': () => import('./games/Checkers.vue'),
  'bingo': () => import('./games/Bingo.vue'),
  'trivia': () => import('./games/Trivia.vue'),
  'starwake': () => import('./games/Starwake.vue'),
  'word-bomb': () => import('./games/WordBomb.vue'),
  'infinite-word-chain': () => import('./games/InfiniteWordChain.vue'),
  'pictionary': () => import('./games/Pictionary.vue'),
  'escape-room': () => import('./games/EscapeRoom.vue'),
  'snakes-ladders': () => import('./games/SnakesLadders.vue'),
  'jigsaw': () => import('./games/Jigsaw.vue'),
  'spot-it': () => import('./games/SpotIt.vue'),
  'blazing-eights': () => import('./games/BlazingEights.vue'),
};

export default defineComponent({
  components: { GameArt, WaitingIndicator, BaseModal, EscapeRoomSelector },
  emits: ['update-connection-status', 'update-player', 'update-room-key'],
  props: {
    socket: {
      type: Object as PropType<Socket>,
      required: true,
    },
    connectionStatus: String,
    roomKey: String,
    player: Number,
    gameId: {
      type: String,
      default: 'black-hole',
    },
    gameName: {
      type: String,
      default: 'Black Hole',
    },
    initialGameState: {
      type: Object,
      default: () => ({ players: [] }),
    },
  },
  data() {
    return {
      copied: false,
      isQRModalOpen: false,
      editingName: false,
      newName: '',
      triviaTab: 'ai' as 'ai' | 'curated',
      customTopic: '',
      triviaCategory: null as string | null,
      triviaDifficulty: '',
      pictionaryTimer: 60,
      pictionaryRounds: 2,
      selectedEscapeRoom: 'abandoned-lab',
      isEscapeRoomSelectorOpen: false,
      diceSpinning: false,
      cyclingRoomName: '',
      cyclingDifficulty: '',
      snakesLaddersBoardType: 'classic' as 'classic' | 'random',
      snakesLaddersGridSize: 10,
      snakesLaddersSnakes: 8,
      snakesLaddersLadders: 8,
      jigsawGridSize: 4 as 4 | 6 | 8,
      blazingEightsTimer: 0 as 0 | 15 | 30,
      pageDarkMode: document.documentElement.classList.contains('dark'),
      darkModeObserver: null as MutationObserver | null,
      isReadyLocal: null as boolean | null,
      aiPending: false,
    };
  },
  computed: {
    isHost(): boolean {
      return this.player === 1;
    },
    supportsAI(): boolean {
      const game = gamesData.find((g) => g.id === this.gameId);
      return !!game?.tags?.includes('ai');
    },
    players(): any[] {
      return this.initialGameState?.players || [];
    },
    minPlayers(): number {
      return this.initialGameState?.minPlayers ?? 2;
    },
    maxPlayers(): number {
      return this.initialGameState?.maxPlayers ?? 2;
    },
    isReady(): boolean {
      if (this.isReadyLocal !== null) {
        return this.isReadyLocal;
      }
      const me = this.players.find((p: any) => p.id === this.socket?.id);
      return !!me?.ready;
    },
    canStartGame(): boolean {
      if (this.diceSpinning || this.players.length < this.minPlayers || !this.players.every((p: any) => p.ready)) {
        return false;
      }
      if (this.gameId === 'trivia' && this.triviaTab === 'ai') {
        if (this.isGeneratingAiTrivia) {
          return false;
        }
      }
      return true;
    },
    triviaOptions(): any {
      return this.initialGameState?.triviaOptions || {};
    },
    isGeneratingAiTrivia(): boolean {
      return !!this.triviaOptions.isGeneratingAi;
    },
    hasAiTriviaQuestions(): boolean {
      return this.triviaOptions.aiQuestionCount === 10;
    },
    isAiQuestionsGeneratedForCurrentTopic(): boolean {
      if (!this.hasAiTriviaQuestions) return false;
      const currentTrimmed = (this.customTopic || '').trim().toLowerCase();
      const generatedTopic = (this.triviaOptions.customTopic || '').trim().toLowerCase();
      return currentTrimmed === generatedTopic;
    },
    aiTriviaError(): string {
      return this.triviaOptions.aiGenerationError || '';
    },
    categories(): Array<{ slug: string; name: string }> {
      return [
        { slug: 'general_knowledge', name: 'General Knowledge' },
        { slug: 'film_and_tv', name: 'Film & TV' },
        { slug: 'music', name: 'Music' },
        { slug: 'arts_and_literature', name: 'Arts & Literature' },
        { slug: 'science', name: 'Science' },
        { slug: 'geography', name: 'Geography' },
        { slug: 'history', name: 'History' },
        { slug: 'sport_and_leisure', name: 'Sports & Leisure' },
        { slug: 'society_and_culture', name: 'Society & Culture' },
        { slug: 'food_and_drink', name: 'Food & Drink' },
      ];
    },
    availableEscapeRooms(): Array<{ id: string; name: string; description: string; difficulty: string }> {
      return this.initialGameState?.availableRooms || [];
    },
    selectedRoomName(): string {
      const room = this.availableEscapeRooms.find((r) => r.id === this.selectedEscapeRoom);
      return room?.name || '';
    },
    selectedRoomDifficulty(): string {
      const room = this.availableEscapeRooms.find((r) => r.id === this.selectedEscapeRoom);
      return room?.difficulty || '';
    },
    selectorTheme(): string {
      return this.pageDarkMode ? 'dark' : 'light';
    },
  },
  watch: {
    'players.length'(newLength) {
      if (newLength >= this.maxPlayers && this.isQRModalOpen) {
        this.closeQRModal();
      }
    },
    'initialGameState.selectedRoomId'(newVal) {
      if (newVal) {
        this.selectedEscapeRoom = newVal;
      }
    },
    players: {
      handler(newPlayers) {
        const me = newPlayers.find((p: any) => p.id === this.socket?.id);
        if (me && this.isReadyLocal !== null && me.ready === this.isReadyLocal) {
          this.isReadyLocal = null;
        }
        this.aiPending = false;
      },
      deep: true,
    },
  },
  methods: {
    generateQRCode() {
      if (!this.roomKey) return;
      this.$nextTick(async () => {
        const canvas = this.$refs.qrCanvas as HTMLCanvasElement;
        if (canvas) {
          const relativePath = this.$router.resolve({ name: 'Menu', query: { join: this.roomKey } }).href;
          const joinUrl = relativePath.startsWith('#')
            ? window.location.origin + window.location.pathname + relativePath
            : window.location.origin + relativePath;
          try {
            const QRCode = (await import('qrcode')).default;
            QRCode.toCanvas(
              canvas,
              joinUrl,
              {
                width: 256,
                margin: 1.5,
                color: {
                  dark: '#000000',
                  light: '#ffffff',
                },
              },
              (error) => {
                if (error) console.error('Failed to generate QR Code:', error);
              }
            );
          } catch (err) {
            console.error('Failed to load qrcode library:', err);
          }
        }
      });
    },
    async openQRModal() {
      this.isQRModalOpen = true;
      await this.$nextTick();
      this.generateQRCode();
    },
    closeQRModal() {
      this.isQRModalOpen = false;
    },
    async copyRoomKey() {
      if (!this.roomKey) return;
      try {
        await navigator.clipboard.writeText(this.roomKey);
        this.copied = true;
        setTimeout(() => {
          this.copied = false;
        }, 2000);
      } catch (err) {
        console.error('Failed to copy text: ', err);
      }
    },
    updateTriviaOptions() {
      if (!this.socket || !this.roomKey) return;
      const cat = this.categories.find((c) => c.slug === this.triviaCategory);

      const isAi = this.triviaTab === 'ai';
      const customTopic = isAi && this.customTopic ? this.customTopic.slice(0, 40) : undefined;
      const categorySlug = !isAi ? (this.triviaCategory || undefined) : undefined;
      const categoryName = !isAi ? cat?.name : undefined;

      this.socket.emit('set-trivia-options', {
        roomKey: this.roomKey,
        categorySlug,
        categoryName,
        difficulty: !isAi ? (this.triviaDifficulty || undefined) : undefined,
        customTopic,
      });
    },
    generateAiTrivia() {
      if (!this.socket || !this.roomKey || !this.customTopic.trim()) return;
      this.triviaTab = 'ai';
      this.updateTriviaOptions();
      this.socket.emit('generate-ai-trivia-questions', {
        roomKey: this.roomKey,
        customTopic: this.customTopic.trim().slice(0, 40),
      });
    },
    updatePictionaryOptions() {
      if (!this.socket || !this.roomKey) return;
      this.socket.emit('set-pictionary-options', {
        roomKey: this.roomKey,
        timerDuration: this.pictionaryTimer,
        roundsPerPlayer: this.pictionaryRounds,
      });
    },
    updateSnakesLaddersOptions() {
      if (!this.socket || !this.roomKey) return;
      this.socket.emit('set-snakes-ladders-options', {
        roomKey: this.roomKey,
        boardType: this.snakesLaddersBoardType,
        gridSize: this.snakesLaddersGridSize,
        snakesCount: this.snakesLaddersSnakes,
        laddersCount: this.snakesLaddersLadders,
      });
    },
    updateJigsawOptions() {
      if (!this.socket || !this.roomKey) return;
      this.socket.emit('set-jigsaw-options', {
        roomKey: this.roomKey,
        gridSize: this.jigsawGridSize,
      });
    },
    updateBlazingEightsOptions() {
      if (!this.socket || !this.roomKey) return;
      this.socket.emit('set-blazing-eights-options', {
        roomKey: this.roomKey,
        turnTimerSeconds: this.blazingEightsTimer,
      });
    },
    openEscapeRoomSelector() {
      this.isEscapeRoomSelectorOpen = true;
    },
    closeEscapeRoomSelector() {
      this.isEscapeRoomSelectorOpen = false;
    },
    onSelectEscapeRoom(id: string) {
      this.selectedEscapeRoom = id;
      this.updateEscapeRoomOptions();
    },
    selectRoom(id: string) {
      this.selectedEscapeRoom = id;
      this.updateEscapeRoomOptions();
    },
    randomEscapeRoom() {
      if (this.diceSpinning) return;
      const rooms = this.availableEscapeRooms;
      if (rooms.length === 0) return;
      this.diceSpinning = true;
      const cycle = setInterval(() => {
        const r = rooms[Math.floor(Math.random() * rooms.length)];
        this.cyclingRoomName = r.name;
        this.cyclingDifficulty = r.difficulty;
      }, 60);
      setTimeout(() => {
        clearInterval(cycle);
        const random = rooms[Math.floor(Math.random() * rooms.length)];
        this.cyclingRoomName = '';
        this.cyclingDifficulty = '';
        this.selectedEscapeRoom = random.id;
        this.updateEscapeRoomOptions();
      }, 500);
    },
    updateEscapeRoomOptions() {
      if (!this.socket || !this.roomKey) return;
      this.socket.emit('set-escape-room-options', {
        roomKey: this.roomKey,
        roomId: this.selectedEscapeRoom,
      });
    },
    toggleReady() {
      if (this.socket && this.roomKey) {
        const currentReady = this.isReady;
        this.isReadyLocal = !currentReady;
        this.socket.emit('toggle-ready', { roomKey: this.roomKey });
      }
    },
    addAIOpponent(difficulty: 'easy' | 'medium' | 'hard' = 'hard') {
      if (this.socket && this.roomKey) {
        this.aiPending = true;
        this.socket.emit('add-ai', { roomKey: this.roomKey, difficulty });
      }
    },
    changeDifficulty(event: Event) {
      const select = event.target as HTMLSelectElement;
      const difficulty = select.value as 'easy' | 'medium' | 'hard';
      if (this.socket && this.roomKey) {
        this.socket.emit('change-difficulty', { roomKey: this.roomKey, difficulty });
      }
    },
    removeAIOpponent() {
      if (this.socket && this.roomKey) {
        this.aiPending = true;
        this.socket.emit('remove-ai', { roomKey: this.roomKey });
      }
    },
    startGame() {
      if (this.socket && this.roomKey && this.canStartGame) {
        this.socket.emit('start-game', { roomKey: this.roomKey });
      }
    },
    startEditing() {
      const me = this.players.find((p: any) => p.id === this.socket?.id);
      this.newName = me?.name || '';
      this.editingName = true;
      this.$nextTick(() => {
        (this.$refs.nameInput as HTMLInputElement[])?.[0]?.focus();
      });
    },
    submitRename() {
      if (!this.editingName) return;
      this.editingName = false;
      const name = this.newName.trim().slice(0, 10);
      if (name && this.socket && this.roomKey) {
        this.socket.emit('rename-player', { roomKey: this.roomKey, name });
      }
    },
    cancelRename() {
      this.editingName = false;
    },
    difficultyLabel(difficulty: string): string {
      const labels: Record<string, string> = {
        'very-easy': 'Very Easy',
        'easy': 'Easy',
        'medium': 'Medium',
        'hard': 'Hard',
        'extreme': 'Extreme',
      };
      return labels[difficulty] || difficulty;
    },
    starColor(difficulty: string): string {
      const colors: Record<string, string> = {
        'very-easy': 'text-emerald-500 dark:text-emerald-400',
        'easy': 'text-cyan-500 dark:text-cyan-400',
        'medium': 'text-amber-500 dark:text-amber-400',
        'hard': 'text-rose-500 dark:text-rose-400',
        'extreme': 'text-purple-500 dark:text-purple-400',
      };
      return colors[difficulty] || 'text-gray-400';
    },
    roomStars(difficulty: string): string {
      const count: Record<string, number> = {
        'very-easy': 1,
        'easy': 2,
        'medium': 3,
        'hard': 4,
        'extreme': 5,
      };
      const n = count[difficulty] || 0;
      return `${n} ★`;
    },
    playerColorClasses(playerNum: number) {
      const colors = [
        'bg-indigo-100 text-indigo-600',
        'bg-pink-100 text-pink-600',
        'bg-emerald-100 text-emerald-600',
        'bg-orange-100 text-orange-600',
        'bg-purple-100 text-purple-600',
        'bg-cyan-100 text-cyan-600',
        'bg-rose-100 text-rose-600',
        'bg-amber-100 text-amber-600',
      ];
      return colors[(playerNum - 1) % colors.length];
    },
  },
  beforeRouteLeave(to: any, from: any, next: any) {
    // Only tell the server to clear the room if we are NOT navigating to the game itself
    const gamePathPrefix = `/${this.gameId}/game`;
    if (this.roomKey && to.path !== '/offline' && !to.path.startsWith(gamePathPrefix)) {
      this.socket.emit('leave-room', { roomKey: this.roomKey });
    }
    next();
  },
  mounted() {
    this.darkModeObserver = new MutationObserver(() => {
      this.pageDarkMode = document.documentElement.classList.contains('dark');
    });
    this.darkModeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    // Preload active game chunk while players are in the lobby
    const preloader = gamePreloaders[this.gameId];
    if (preloader) {
      preloader().catch((err) => {
        console.warn('Failed to preload game component:', err);
      });
    }
  },
  beforeUnmount() {
    this.darkModeObserver?.disconnect();
  },
});
</script>

<style scoped>
.lobby {
  --ink: #181527;
  --paper: #fffdf8;
  --gold: #ffdc45;
  color: var(--ink);
  width: min(924px, 100% - 48px);
  margin: 0 auto;
  padding: clamp(32px, 11vh, 132px) 0 48px;
}
.dark .lobby { --ink: #f7f3ff; --paper: #292640; }
header, .leave, .code-row, .copy, .copy span, .vacancy, .actions button, h2 {
  display: flex;
  align-items: center;
  gap: 10px;
}
header { gap: 16px; margin-bottom: 28px; }
header p, h2, .leave, .actions button, .copy span {
  font-weight: 800;
  text-transform: uppercase;
}
header p { font-size: 13px; letter-spacing: .12em; }
h1 {
  font: 900 clamp(36px, 5vw, 56px)/1 var(--font-display);
  text-transform: uppercase;
  transform: skewX(-9deg);
  color: var(--gold);
  -webkit-text-stroke: .12em #181527;
  paint-order: stroke fill;
  text-shadow: .04em .12em #181527;
  margin-top: 4px;
}
.leave { margin-left: auto; white-space: nowrap; padding: 10px 0; font-size: 14px; }
.leave:hover { text-decoration: underline; }
.room, .notice {
  border: 3px solid;
  background: var(--paper);
  box-shadow: 7px 7px #181527;
}
.room { display: grid; grid-template-columns: 42% minmax(0, 1fr); }
.invite { border-right: 3px solid; }
.art { border-bottom: 3px solid var(--ink); }
.art:only-child { height: 100%; border-bottom: none; }
.share { padding: 22px 24px 28px; }
h2 { font: 850 24px/1.2 var(--font-display); margin-bottom: 16px; }
h2 span { margin-left: auto; font-size: 18px; }
.share h2 { font-size: 17px; margin-bottom: 10px; }
.copy, .qr, .actions button, .ai {
  border: 3px solid var(--ink);
  box-shadow: 3px 3px #181527;
  cursor: pointer;
  transition: transform .12s, box-shadow .12s;
  justify-content: center;
  min-height: 54px;
}
.copy { flex: 1; background: var(--gold); color: #181527; gap: 16px; }
.copy strong { font: 900 27px monospace; letter-spacing: .08em; }
.copy span { gap: 5px; font-size: 12px; }
.qr { width: 54px; }
.setup { display: flex; flex-direction: column; padding: 30px; min-width: 0; }
.players-scroll { margin-bottom: 22px; flex-shrink: 0; }
.players-scroll > div { min-height: 68px; gap: 10px; }
.slot {
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
  font: 850 18px var(--font-display);
}
.vacancy { border: 2px dashed color-mix(in srgb, var(--ink) 45%, transparent); padding: 12px; }
.vacancy .slot { border: 2px dashed; opacity: .65; }
.ai { min-height: 36px; font-size: 12px; font-weight: 800; border-width: 2px; padding: 0 10px; }
.actions { display: flex; gap: 14px; flex-wrap: wrap; margin-top: auto; }
.actions p { width: 100%; font-size: 14px; font-weight: 700; }
.actions button { flex: 1; color: #181527; background: var(--gold); }
.actions .ready[aria-pressed=true] { color: inherit; background: var(--paper); }
.actions .start { background: #44e3a6; }
.actions button:disabled { background: #dcdce3; color: #585769; box-shadow: none; cursor: not-allowed; }
:is(.copy,.qr,.actions button,.ai):enabled:hover { transform: translate(-1px,-1px); box-shadow: 4px 4px #181527; }
:is(.copy,.qr,.actions button,.ai):enabled:active { transform: translate(3px,3px); box-shadow: none; }
.lobby :focus-visible { outline: 3px solid #8954ef; outline-offset: 2px; }
@media (max-width: 900px) {
  .share, .setup { padding: 20px; }
  .copy strong { font-size: 22px; }
  .copy { gap: 8px; }
  .actions button { font-size: 14px; }
}
@media (max-width: 760px) {
  .lobby { width: min(500px, 100% - 36px); padding-top: 24px; }
  header { gap: 10px; margin-bottom: 20px; }
  header img { width: 38px; flex: none; }
  header p, .leave { font-size: 11px; }
  .leave { flex-direction: column; gap: 2px; }
  h1 { font-size: clamp(21px, 6.8vw, 34px); line-height: 1.1; }
  .room { display: block; box-shadow: 5px 5px #181527; }
  .invite { border: none; }
  .art { aspect-ratio: 2.9; }
  .art:only-child { height: auto; border-bottom: 3px solid var(--ink); }
  .art :deep(svg:not(.backdrop)) { position: absolute; width: 62%; }
  .share { padding-bottom: 4px; }
  h2 { font-size: 20px; margin-bottom: 10px; }
  .share h2 { font-size: 14px; }
  .players-scroll > div { padding: 9px; min-height: 60px; gap: 6px; }
  .slot { width: 32px; height: 32px; font-size: 14px; }
  .ai { padding: 0 6px; font-size: 11px; }
  .actions { gap: 10px; }
  .actions button { gap: 5px; min-height: 48px; }
}
@media (max-width: 400px) {
  .share, .setup { padding: 14px; }
  .share { padding-bottom: 4px; }
  .players-scroll { font-size: 14px; }
  .copy strong { font-size: 20px; }
  .actions button { font-size: 12px; }
  .copy svg, .ai svg { display: none; }
}
@keyframes dice-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
.dice-spin {
  animation: dice-spin 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
}

.roulette-cell {
  display: inline-block;
}
.roulette-cycling {
  animation: roulette-flip 0.06s ease-in-out infinite alternate;
}
@keyframes roulette-flip {
  from { transform: translateY(-2px); opacity: 0.6; }
  to { transform: translateY(2px); opacity: 1; }
}
</style>
