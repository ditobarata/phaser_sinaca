const config = {
    type: Phaser.AUTO,
    width: 1024, // Sesuaikan dengan ukuran gambar 0.jpg
    height: 1024,
    parent: 'game-container',
    scene: {
        preload: preload,
        create: create
    }
};

const game = new Phaser.Game(config);

function preload() {
    // Memuat latar belakang
    this.load.image('background', 'assets/backgrounds/0.png');
    
    // Memuat data JSON aset
    this.load.json('assetsData', 'assets.json');
}

function create() {
    const styleEja = { 
        fontFamily: '"Fredoka One"', // Gunakan nama font dari Google Fonts
        fontSize: '64px', 
        fill: '#FF5733', 
        align: 'center',
        stroke: '#ffffff',
        strokeThickness: 8
    };

    // Menampilkan latar belakang di tengah layar
    this.add.image(512, 512, 'background');

    // Variabel untuk menyimpan popup yang sedang aktif
    let activePopups = [];

    // Listener global: jika layar ditap di sembarang tempat (bukan objek interaktif), hapus popup
    this.input.on('pointerdown', (pointer, gameObjects) => {
        if (gameObjects.length === 0) {
            if (activePopups.length > 0) {
                activePopups.forEach(text => {
                    if (text.scene) text.destroy();
                });
                activePopups = [];
            }
            // Hapus bubbleGroup juga jika ada
            if (this.bubbleGroup) {
                this.bubbleGroup.destroy(true);
                this.bubbleGroup = null;
            }
        }
    });

    // --- LOGIKA DINAMIS DARI JSON ---
    
    // 1. Ambil data dari cache JSON
    const assetsData = this.cache.json.get('assetsData');
    
    // 2. Acak dan ambil 5 sprite dari properti 'files'
    // Kita perlu menyalin array dulu agar cache asli tidak teracak permanen jika scene di-restart
    const selectedSprites = Phaser.Utils.Array.Shuffle([...assetsData.files]).slice(0, 5);

    // 3. Load gambar sprite terpilih secara dinamis
    selectedSprites.forEach(item => {
        this.load.image(item.name, assetsData.path + item.name + ".png");
    });

    // 4. Listener saat loading selesai
    this.load.once('complete', () => {
        const startX = 1024 / 6;
        const gap = 1024 / 6;

        selectedSprites.forEach((item, index) => {
            const name = item.name;
            // Tampilkan sprite berjejer
            let sprite = this.add.image(startX + (index * gap), 700, name);
            sprite.setScale(0.5); // Sesuaikan skala agar muat
            sprite.setInteractive({ useHandCursor: true });

            sprite.on('pointerdown', () => {
                // Hapus bubble lama
                if (this.bubbleGroup) this.bubbleGroup.destroy(true);
                this.bubbleGroup = this.add.group();

                // --- GENERATE DATA TEKS ---
                // Baris 1: Ejaan (g - a - j - a - h)
                let row1 = [];
                name.split('').forEach((char, i, arr) => {
                    row1.push({ text: char, interactive: true });
                    if (i < arr.length - 1) row1.push({ text: " - ", interactive: false });
                });

                // Baris 2: Suku Kata (Regex sederhana)
                const syllableRegex = /[^aeiou]*[aeiou](?:[^aeiou](?![aeiou]))?/gi;
                const syllables = name.match(syllableRegex) || [name];
                let row2 = [];
                syllables.forEach((syl, i) => {
                    row2.push({ text: syl, interactive: true });
                    if (i < syllables.length - 1) row2.push({ text: " - ", interactive: false });
                });

                // Baris 3: Kata Utuh
                let row3 = [{ text: name, interactive: true }];

                const rows = [row1, row2, row3];
                
                // --- TAMPILKAN BUBBLE ---
                let currentY = sprite.y - 200;
                const spacing = 70;
                const style = { fontFamily: '"Fredoka One"', fontSize: '32px', fill: '#000000', align: 'center' };

                rows.forEach(rowParts => {
                    let totalWidth = 0;
                    let maxHeight = 0;
                    let textObjs = [];

                    rowParts.forEach(part => {
                        let t = this.add.text(0, 0, part.text, style);
                        t.setDepth(2);
                        t.setData('partData', part);
                        textObjs.push(t);
                        totalWidth += t.width;
                        maxHeight = Math.max(maxHeight, t.height);
                    });

                    let startXText = sprite.x - (totalWidth / 2);
                    let currentX = startXText;

                    textObjs.forEach(t => {
                        const part = t.getData('partData');
                        t.setOrigin(0.5, 0.5);
                        t.setPosition(currentX + t.width / 2, currentY);

                        if (part.interactive) {
                            t.setInteractive({ useHandCursor: true });
                            t.on('pointerdown', () => {
                                const utterance = new SpeechSynthesisUtterance(part.text);
                                utterance.lang = 'id-ID';
                                window.speechSynthesis.speak(utterance);
                                this.tweens.add({ targets: t, scale: 1.3, duration: 100, yoyo: true });
                            });
                        }
                        this.bubbleGroup.add(t);
                        currentX += t.width;
                    });

                    let bubbleBox = this.add.graphics({ x: sprite.x, y: currentY }).setDepth(1);
                    const padding = 15;
                    const boxWidth = totalWidth + padding * 2;
                    const boxHeight = maxHeight + padding * 2;

                    bubbleBox.fillStyle(0xffffff, 1);
                    bubbleBox.lineStyle(4, 0x000000, 1);
                    bubbleBox.fillRoundedRect(-boxWidth/2, -boxHeight/2, boxWidth, boxHeight, 15);
                    bubbleBox.strokeRoundedRect(-boxWidth/2, -boxHeight/2, boxWidth, boxHeight, 15);

                    this.bubbleGroup.add(bubbleBox);
                    currentY += spacing;
                });

                // Animasi muncul
                this.bubbleGroup.getChildren().forEach(child => {
                    child.setScale(0);
                    this.tweens.add({ targets: child, scale: 1, duration: 300, ease: 'Back.easeOut' });
                });
            });
        });
    });

    // Mulai loading aset tambahan
    this.load.start();
}