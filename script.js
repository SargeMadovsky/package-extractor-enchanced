document.addEventListener('DOMContentLoaded', () => {
    // --- Configuration & State ---
    const translations = {
        en: {
            title: "Package Extractor",
            description: "Extract textures and models from .unitypackage files directly in your browser.",
            "description-end": "",
            creator: "Created by ",
            repository: "Repository: ",
            dropZone: "Drag & Drop .unitypackage here",
            excludeMeta: "Exclude .meta files",
            categorizeByExtension: "Categorize by type",
            maintainStructure: "Keep folder structure",
            showFileSize: "Show file size",
            checkerboardBg: "Transparency grid",
            showPngGrid: "Gallery View",
            pngGridScale: "Thumbnail Size:",
            downloadAll: "Download All (ZIP)",
            downloadCategory: "Download {0} (ZIP)",
            errorMessage: "Error processing package.",
            unpacking: "Unpacking… {0}%",
            zipping: "Creating ZIP… {0}%",
            invalidFile: "Please drop a .unitypackage file.",
            selectAll: "Select All",
            deselectAll: "Deselect All",
            selectedCount: "{0} Selected",
            downloadSelected: "Download Selected",
            clearSelection: "Clear",
            sortNameAsc: "Name (A-Z)",
            sortNameDesc: "Name (Z-A)",
            sortSizeAsc: "Size (Smallest)",
            sortSizeDesc: "Size (Largest)"
        },
        ja: {
            title: "開ける君",
            description: "ブラウザーから.unitypackageの中身（テクスチャやモデル）を抽出できます。",
            "description-end": "",
            creator: "作成者: ",
            repository: "リポジトリ: ",
            dropZone: ".unitypackageをここにドラッグ＆ドロップ",
            excludeMeta: ".metaを除外",
            categorizeByExtension: "拡張子ごとに分ける",
            maintainStructure: "フォルダ構造を維持",
            enablePreview: "プレビューを表示",
            showFileSize: "サイズを表示",
            checkerboardBg: "透過背景を表示",
            showPngGrid: "ギャラリー表示",
            pngGridScale: "サイズ:",
            downloadAll: "一括ダウンロード (ZIP)",
            downloadCategory: "{0}をダウンロード (ZIP)",
            errorMessage: "エラーが発生しました。",
            unpacking: "展開中… {0}%",
            zipping: "ZIPを作成中… {0}%",
            invalidFile: ".unitypackageファイルのみ対応しています。",
            selectAll: "すべて選択",
            deselectAll: "選択解除",
            selectedCount: "{0}個を選択中",
            downloadSelected: "選択したファイルを保存",
            clearSelection: "クリア",
            sortNameAsc: "名前順 (昇順)",
            sortNameDesc: "名前順 (降順)",
            sortSizeAsc: "サイズ順 (小さい順)",
            sortSizeDesc: "サイズ順 (大きい順)"
        },
        ko: {
            title: "Package Extractor",
            description: "브라우저에서 .unitypackage 파일의 텍스처와 모델을 추출할 수 있습니다.",
            "description-end": "",
            creator: "제작자: ",
            repository: "리포지토리: ",
            dropZone: ".unitypackage를 여기에 드롭",
            excludeMeta: ".meta 제외",
            categorizeByExtension: "확장자별 분류",
            maintainStructure: "폴더 구조 유지",
            enablePreview: "미리보기 활성화",
            showFileSize: "파일 크기 표시",
            checkerboardBg: "투명 배경 표시",
            showPngGrid: "갤러리 뷰",
            pngGridScale: "크기:",
            downloadAll: "전체 다운로드 (ZIP)",
            downloadCategory: "{0} 다운로드 (ZIP)",
            errorMessage: "오류가 발생했습니다.",
            unpacking: "압축 해제 중… {0}%",
            zipping: "ZIP 생성 중… {0}%",
            invalidFile: ".unitypackage 파일만 지원합니다.",
            selectAll: "모두 선택",
            deselectAll: "선택 해제",
            selectedCount: "{0}개 선택됨",
            downloadSelected: "선택 항목 다운로드",
            clearSelection: "취소",
            sortNameAsc: "이름순 (A-Z)",
            sortNameDesc: "이름순 (Z-A)",
            sortSizeAsc: "크기순 (작은순)",
            sortSizeDesc: "크기순 (큰순)"
        }
    };

    let extractedFiles = {};
    let packageName = ''; // Name of the open package, without its extension
    let activeObjectUrls = [];
    let selectedPaths = new Set();
    let taskRunning = false;

    // Drag & Shift Selection State
    let isDragging = false;
    let dragMode = true; // true = select, false = deselect
    let lastSelectedPath = null;

    // Window-level mouseup to stop dragging
    window.addEventListener('mouseup', () => {
        isDragging = false;
    });

    // --- DOM Elements ---
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const fileList = document.getElementById('fileList');
    const excludeMetaCheckbox = document.getElementById('excludeMeta');
    const categorizeByExtensionCheckbox = document.getElementById('categorizeByExtension');
    const maintainStructureCheckbox = document.getElementById('maintainStructure');
    // enablePreviewCheckbox removed
    const showFileSizeCheckbox = document.getElementById('showFileSize');
    const checkerboardBgCheckbox = document.getElementById('checkerboardBg');
    const showPngGridCheckbox = document.getElementById('showPngGrid');
    const pngGrid = document.getElementById('pngGrid');
    const pngGridControls = document.getElementById('pngGridControls');
    const pngGridScale = document.getElementById('pngGridScale');
    const sortOrderSelect = document.getElementById('sortOrder');
    const downloadAllBtn = document.getElementById('downloadAllBtn');

    const progressBar = document.getElementById('progressBar');

    // Selection Bar
    const selectionBar = document.getElementById('selectionBar');
    const selectionCount = document.getElementById('selectionCount');
    const downloadSelectedBtn = document.getElementById('downloadSelectedBtn');
    const clearSelectionBtn = document.getElementById('clearSelectionBtn');

    // Create 'Select All' button for Grid
    const gridSelectAllBtn = document.createElement('button');
    gridSelectAllBtn.id = 'gridSelectAllBtn';
    gridSelectAllBtn.className = 'grid-select-all';

    // --- Language ---
    let currentLanguage = navigator.language.split('-')[0];
    if (!translations[currentLanguage]) currentLanguage = 'en';

    function updateLanguage(lang) {
        document.querySelectorAll('[data-lang]').forEach(el => {
            const key = el.getAttribute('data-lang');
            if (translations[lang][key]) {
                el.textContent = translations[lang][key];
            }
        });
        gridSelectAllBtn.textContent = translations[lang].selectAll;
        if (selectionBar.classList.contains('visible')) updateSelectionUI();
    }
    updateLanguage(currentLanguage);

    // --- Core Logic ---
    // Packages can be several GB, and unpack to far more than that. Nothing here may hold a
    // whole package, archive or asset in one buffer: data is streamed in chunks and collected
    // in Blobs, which the browser can move from memory to disk.

    // Collects chunks of bytes into a Blob, keeping only a few MB in script memory.
    class BlobWriter {
        constructor() {
            this.parts = [];
            this.pending = [];
            this.pendingSize = 0;
        }

        async write(chunk) {
            this.pending.push(chunk);
            this.pendingSize += chunk.length;
            if (this.pendingSize >= BlobWriter.FLUSH_SIZE) await this.flush();
        }

        async flush() {
            this.parts.push(await BlobWriter.store(this.pending));
            this.pending = [];
            this.pendingSize = 0;
        }

        async finish() {
            if (this.pendingSize > 0) await this.flush();
            return new Blob(this.parts);
        }

        // Creates a Blob and waits until the browser has really stored it, which a read proves.
        // This keeps us from outrunning the disk, and reports a lack of space here, not later.
        static async store(chunks) {
            for (let attempt = 1; ; attempt++) {
                const blob = new Blob(chunks);
                try {
                    await blob.slice(-1).arrayBuffer();
                    return blob;
                } catch (error) {
                    // Chrome only starts moving Blobs to disk a moment after the first one is
                    // created. Until then it refuses more than about 500 MB, so try again.
                    if (attempt === BlobWriter.MAX_ATTEMPTS) throw error;
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
            }
        }
    }
    BlobWriter.MAX_ATTEMPTS = 10;
    BlobWriter.FLUSH_SIZE = 16 * 1024 * 1024;

    // Reads exact byte counts from a stream whose chunks have arbitrary sizes.
    class ByteReader {
        constructor(stream) {
            this.reader = stream.getReader();
            this.chunk = new Uint8Array(0);
        }

        // Returns between 1 and max bytes, or null at the end of the stream.
        async readSome(max) {
            while (this.chunk.length === 0) {
                const { done, value } = await this.reader.read();
                if (done) return null;
                this.chunk = value;
            }
            const result = this.chunk.subarray(0, max);
            this.chunk = this.chunk.subarray(result.length);
            return result;
        }

        // Passes exactly size bytes to onChunk.
        async read(size, onChunk) {
            while (size > 0) {
                const chunk = await this.readSome(size);
                if (!chunk) throw new Error('Unexpected end of package');
                size -= chunk.length;
                await onChunk(chunk);
            }
        }

        // Returns a 512-byte tar header, or null if the stream ends first.
        async readHeader() {
            const header = new Uint8Array(512);
            let filled = 0;
            while (filled < 512) {
                const chunk = await this.readSome(512 - filled);
                if (!chunk) return null;
                header.set(chunk, filled);
                filled += chunk.length;
            }
            return header;
        }
    }

    class UnityExtractClient {
        // Returns { path: Blob }. onProgress receives a fraction from 0 to 1.
        async extract(file, onProgress) {
            let bytesRead = 0;
            const counter = new TransformStream({
                transform(chunk, controller) {
                    bytesRead += chunk.length;
                    onProgress(bytesRead / file.size);
                    controller.enqueue(chunk);
                }
            });
            const tar = file.stream()
                .pipeThrough(counter)
                .pipeThrough(new DecompressionStream('gzip'));
            const reader = new ByteReader(tar);
            try {
                return this.convert(await this.parseTarball(reader));
            } finally {
                // Stops reading the file if parsing ended early.
                reader.reader.cancel().catch(() => { });
            }
        }

        async parseTarball(reader) {
            const files = {};
            const decoder = new TextDecoder();
            let header;
            while ((header = await reader.readHeader())) {
                const name = decoder.decode(header.subarray(0, 100)).replace(/\0/g, '').trim();
                const size = this.parseSize(header.subarray(124, 136));
                if (isNaN(size)) break; // Zero block: end of archive

                if (size > 0) {
                    const writer = new BlobWriter();
                    await reader.read(size, chunk => writer.write(chunk));
                    const blob = await writer.finish();
                    // Paths are tiny, and needed to name the other files
                    files[name] = name.endsWith('/pathname') ? await blob.text() : blob;
                }

                // Entries are padded to a multiple of 512 bytes
                await reader.read((512 - size % 512) % 512, () => { });
            }
            return files;
        }

        parseSize(field) {
            // Sizes of 8 GB and up do not fit in octal digits and are stored in binary,
            // which is marked by the highest bit
            if (field[0] & 0x80) {
                return field.subarray(1).reduce((size, byte) => size * 256 + byte, field[0] & 0x7f);
            }
            return parseInt(new TextDecoder().decode(field).trim(), 8);
        }

        convert(files) {
            const convertedFiles = {};
            const directories = Object.keys(files).filter(f => f.endsWith('/pathname'));
            for (const dir of directories) {
                const basePath = dir.replace('/pathname', '');
                const newPath = files[dir].split('\n')[0].trim();
                if (!newPath) continue;

                const assetPath = `${basePath}/asset`;
                const metaPath1 = `${basePath}/asset.meta`;
                const metaPath2 = `${basePath}/metaData`; // Fallback

                if (files[assetPath]) convertedFiles[newPath] = files[assetPath];
                if (files[metaPath1]) convertedFiles[`${newPath}.meta`] = files[metaPath1];
                else if (files[metaPath2]) convertedFiles[`${newPath}.meta`] = files[metaPath2];
            }
            return convertedFiles;
        }
    }

    // Builds a ZIP as a Blob. Switches to ZIP64 where the classic format runs out:
    // 4 GB per file or archive, 65535 files.
    class ZipBuilder {
        constructor() {
            this.parts = [];
            this.centralParts = [];
            this.offset = 0;
            this.count = 0;

            const now = new Date();
            this.dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
            this.dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
        }

        // Little-endian fields, each given as [byteCount, value]
        static bytes(...fields) {
            const result = new Uint8Array(fields.reduce((sum, [length]) => sum + length, 0));
            let pos = 0;
            for (let [length, value] of fields) {
                while (length-- > 0) {
                    result[pos++] = value % 256;
                    value = Math.floor(value / 256);
                }
            }
            return result;
        }

        // Compresses to gzip, which is raw deflate data (what ZIP needs) between a 10-byte header
        // and a trailer with the CRC-32, so the browser computes the checksum for us.
        async deflate(blob, onBytes) {
            const counter = new TransformStream({
                transform(chunk, controller) {
                    onBytes(chunk.length);
                    controller.enqueue(chunk);
                }
            });
            const reader = blob.stream()
                .pipeThrough(counter)
                .pipeThrough(new CompressionStream('gzip'))
                .getReader();
            const writer = new BlobWriter();
            for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                await writer.write(value);
            }
            const gzip = await writer.finish();
            const flags = new Uint8Array(await gzip.slice(3, 4).arrayBuffer())[0];
            if (flags !== 0) throw new Error('Unexpected gzip header');
            const trailer = new DataView(await gzip.slice(-8).arrayBuffer());
            return { data: gzip.slice(10, -8), crc: trailer.getUint32(0, true) };
        }

        async add(name, blob, onBytes) {
            const MAX32 = 0xFFFFFFFF;
            const { bytes } = ZipBuilder;
            const { data, crc } = await this.deflate(blob, onBytes);
            const nameBytes = new TextEncoder().encode(name);

            const bigSize = blob.size >= MAX32 || data.size >= MAX32;
            const bigOffset = this.offset >= MAX32;
            const sizes64 = bigSize ? [[8, blob.size], [8, data.size]] : [];
            const offset64 = bigOffset ? [[8, this.offset]] : [];
            const extra = fields => fields.length
                ? bytes([2, 0x0001], [2, fields.length * 8], ...fields)
                : new Uint8Array(0);
            const localExtra = extra(sizes64);
            const centralExtra = extra([...sizes64, ...offset64]);

            const common = extraLength => [
                [2, bigSize || bigOffset ? 45 : 20], // Version needed
                [2, 0x0800],                         // UTF-8 names
                [2, 8],                              // Deflate
                [2, this.dosTime],
                [2, this.dosDate],
                [4, crc],
                [4, bigSize ? MAX32 : data.size],
                [4, bigSize ? MAX32 : blob.size],
                [2, nameBytes.length],
                [2, extraLength]
            ];

            const local = bytes([4, 0x04034b50], ...common(localExtra.length));
            this.centralParts.push(
                bytes(
                    [4, 0x02014b50], [2, 45], ...common(centralExtra.length),
                    [2, 0], [2, 0], [2, 0], [4, 0], // Comment, disk, attributes
                    [4, bigOffset ? MAX32 : this.offset]
                ),
                nameBytes, centralExtra
            );
            this.parts.push(local, nameBytes, localExtra, data);
            this.offset += local.length + nameBytes.length + localExtra.length + data.size;
            this.count++;
        }

        finish() {
            const { bytes } = ZipBuilder;
            const central = new Blob(this.centralParts);
            const end = [];
            if (this.count >= 0xFFFF || this.offset >= 0xFFFFFFFF || central.size >= 0xFFFFFFFF) {
                end.push(
                    bytes(
                        [4, 0x06064b50], [8, 44], [2, 45], [2, 45], [4, 0], [4, 0],
                        [8, this.count], [8, this.count], [8, central.size], [8, this.offset]
                    ),
                    bytes([4, 0x07064b50], [4, 0], [8, this.offset + central.size], [4, 1])
                );
            }
            const count16 = Math.min(this.count, 0xFFFF);
            end.push(bytes(
                [4, 0x06054b50], [2, 0], [2, 0], [2, count16], [2, count16],
                [4, Math.min(central.size, 0xFFFFFFFF)], [4, Math.min(this.offset, 0xFFFFFFFF)], [2, 0]
            ));
            return new Blob([...this.parts, central, ...end], { type: 'application/zip' });
        }
    }

    function formatFileSize(bytes) {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    }

    const extractor = new UnityExtractClient();

    // --- Event Handlers ---
    dropZone.addEventListener('dragover', (e) => { e.preventDefault(); e.stopPropagation(); });
    dropZone.addEventListener('drop', async (e) => {
        e.preventDefault(); e.stopPropagation();
        const files = e.dataTransfer.files;
        if (files.length > 0 && files[0].name.endsWith('.unitypackage')) {
            await processUnityPackage(files[0]);
        } else {
            alert(translations[currentLanguage].invalidFile);
        }
    });
    dropZone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (file) await processUnityPackage(file);
        fileInput.value = ''; // Allow choosing the same file again
    });

    [excludeMetaCheckbox, categorizeByExtensionCheckbox, maintainStructureCheckbox, showFileSizeCheckbox, showPngGridCheckbox, checkerboardBgCheckbox].forEach(cb => {
        cb.addEventListener('change', () => displayExtractedFiles(extractedFiles));
    });

    pngGridScale.addEventListener('input', (e) => {
        const scaleVal = parseInt(e.target.value, 10) || 30;
        // Map 0-100 to roughly 80px - 250px
        const minSize = 80;
        const maxSize = 250;
        const itemSize = minSize + (scaleVal / 100) * (maxSize - minSize);

        // Update CSS variable only - almost zero cost
        pngGrid.style.setProperty('--grid-item-size', `${Math.floor(itemSize)}px`);
    });

    sortOrderSelect.addEventListener('change', () => {
        // Trigger re-render to apply new sort order
        displayExtractedFiles(extractedFiles);
    });

    downloadAllBtn.addEventListener('click', downloadAll);
    downloadSelectedBtn.addEventListener('click', downloadSelected);
    clearSelectionBtn.addEventListener('click', clearSelection);

    gridSelectAllBtn.addEventListener('click', () => {
        const gridItems = document.querySelectorAll('.png-node');
        const allSelected = Array.from(gridItems).every(item => item.classList.contains('selected'));
        gridItems.forEach(item => {
            const path = item.dataset.path;
            allSelected ? selectedPaths.delete(path) : selectedPaths.add(path);
        });
        updateSelectionUI();
        displayExtractedFiles(extractedFiles);
    });

    // --- Processing ---
    // Runs one long operation at a time, showing its progress and any error.
    async function runTask(labelKey, task) {
        if (taskRunning) return;
        taskRunning = true;
        const showProgress = (fraction) => {
            const percent = Math.min(100, Math.floor(fraction * 100));
            const text = translations[currentLanguage][labelKey].replace('{0}', percent);
            if (progressBar.textContent !== text) progressBar.textContent = text;
        };
        showProgress(0);
        progressBar.classList.add('visible');
        try {
            await task(showProgress);
        } catch (error) {
            console.error(error);
            alert(`${translations[currentLanguage].errorMessage}\n${error.message}`);
        } finally {
            progressBar.classList.remove('visible');
            taskRunning = false;
        }
    }

    function processUnityPackage(file) {
        return runTask('unpacking', async (onProgress) => {
            extractedFiles = await extractor.extract(file, onProgress);
            packageName = file.name.replace(/\.unitypackage$/i, '');
            selectedPaths.clear();
            updateSelectionUI();

            // Force select the Grid View for PNGs by default if not set
            // showPngGridCheckbox.checked = true; // User preference? Let's check it by default in HTML actually.

            displayExtractedFiles(extractedFiles);
            downloadAllBtn.style.display = 'block';
        });
    }

    function toggleFileSelection(path, forceState = null) {
        let isSelected = selectedPaths.has(path);

        // Determine new state
        const newState = forceState !== null ? forceState : !isSelected;

        if (newState) {
            selectedPaths.add(path);
        } else {
            selectedPaths.delete(path);
        }

        // Update specific node UI immediately for better performance during drag
        const node = document.querySelector(`.png-node[data-path="${CSS.escape(path)}"]`);
        if (node) {
            node.classList.toggle('selected', newState);
        }

        updateSelectionUI(false); // Pass false to skip full DOM sync if optimizing
    }

    function updateSelectionUI(syncGrid = true) {
        const count = selectedPaths.size;
        selectionCount.textContent = translations[currentLanguage].selectedCount.replace('{0}', count);
        selectionBar.classList.toggle('visible', count > 0);

        // Sync Checkboxes
        document.querySelectorAll('input.file-checkbox').forEach(cb => {
            cb.checked = selectedPaths.has(cb.dataset.path);
        });

        // Sync Grid Items (only if requested, to avoid double-work during internal updates)
        if (syncGrid) {
            document.querySelectorAll('.png-node').forEach(node => {
                node.classList.toggle('selected', selectedPaths.has(node.dataset.path));
            });
        }
    }

    function clearSelection() {
        selectedPaths.clear();
        updateSelectionUI();
    }

    function displayExtractedFiles(files) {
        fileList.innerHTML = '';
        pngGrid.innerHTML = '';

        // Release previous URLs: each one keeps its file's data stored
        activeObjectUrls.forEach(url => URL.revokeObjectURL(url));
        activeObjectUrls = [];

        if (!files || Object.keys(files).length === 0) return;

        const categorizedFiles = {};
        for (const [path, content] of Object.entries(files)) {
            if (excludeMetaCheckbox.checked && path.endsWith('.meta')) continue;
            const extension = path.split('.').pop().toLowerCase();
            if (!categorizedFiles[extension]) categorizedFiles[extension] = [];
            categorizedFiles[extension].push({ path, content });
        }

        // --- Gallery View (Grid) for images ---
        const imageExtensions = ['png', 'jpg', 'jpeg', 'gif', 'bmp'];
        const hasImages = imageExtensions.some(ext => categorizedFiles[ext] && categorizedFiles[ext].length > 0);

        if (showPngGridCheckbox.checked && hasImages) {
            updatePngGrid(categorizedFiles);
        }

        // --- List View for everything else (or PNGs if grid disabled) ---
        if (categorizeByExtensionCheckbox.checked) {
            for (const [extension, catFiles] of Object.entries(categorizedFiles)) {
                if (imageExtensions.includes(extension) && showPngGridCheckbox.checked) continue; // Skip images in list if grid is on

                const category = document.createElement('div');
                category.className = 'category';

                const h3 = document.createElement('h3');
                h3.textContent = extension.toUpperCase();

                // Select All Button for Category
                const catSelectBtn = document.createElement('button');
                catSelectBtn.textContent = translations[currentLanguage].selectAll;
                catSelectBtn.style.fontSize = '0.7em';
                catSelectBtn.addEventListener('click', () => {
                    catFiles.forEach(f => selectedPaths.add(f.path));
                    updateSelectionUI();
                });

                // Download Category Button
                const dlBtn = document.createElement('button');
                dlBtn.textContent = '↓'; // Compact download icon
                dlBtn.title = translations[currentLanguage].downloadCategory.replace('{0}', extension.toUpperCase());
                dlBtn.addEventListener('click', () => downloadCategory(extension, catFiles));

                const actionsDiv = document.createElement('div');
                actionsDiv.style.display = 'flex';
                actionsDiv.style.gap = '10px';
                actionsDiv.appendChild(catSelectBtn);
                actionsDiv.appendChild(dlBtn);

                h3.appendChild(actionsDiv);
                category.appendChild(h3);

                const ul = document.createElement('ul');
                catFiles.forEach(file => {
                    ul.appendChild(createFileListItem(file.path, file.content));
                });
                category.appendChild(ul);
                fileList.appendChild(category);
            }
        } else {
            // Flat list
            const ul = document.createElement('ul');
            Object.values(categorizedFiles).flat().forEach(file => {
                if (showPngGridCheckbox.checked && isImageFile(file.path)) return;
                ul.appendChild(createFileListItem(file.path, file.content));
            });
            fileList.appendChild(ul);
        }

        updateLanguage(currentLanguage);
    }

    function createFileListItem(path, content) {
        const li = document.createElement('li');

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'file-checkbox';
        checkbox.dataset.path = path;
        checkbox.checked = selectedPaths.has(path);
        checkbox.addEventListener('change', () => toggleFileSelection(path));

        const a = document.createElement('a');
        const blob = new Blob([content], { type: 'application/octet-stream' });
        const url = URL.createObjectURL(blob);
        activeObjectUrls.push(url);
        a.href = url;
        a.textContent = maintainStructureCheckbox.checked ? path : path.split('/').pop();
        a.download = a.textContent;

        li.appendChild(checkbox);
        li.appendChild(a);


        return li;
    }

    function isImageFile(path) {
        return ['png', 'jpg', 'jpeg', 'gif', 'bmp'].includes(path.split('.').pop().toLowerCase());
    }

    function updatePngGrid(categorizedFiles) {
        const imageFiles = [];
        ['png', 'jpg', 'jpeg', 'gif', 'bmp'].forEach(ext => {
            if (categorizedFiles[ext]) {
                imageFiles.push(...categorizedFiles[ext]);
            }
        });

        if (imageFiles.length === 0) {
            pngGrid.style.display = 'none';
            pngGridControls.style.display = 'none';
            return;
        }

        // Sort Files
        const sortOrder = sortOrderSelect.value;
        imageFiles.sort((a, b) => {
            const pathA = a.path.split('/').pop().toLowerCase();
            const pathB = b.path.split('/').pop().toLowerCase();
            const sizeA = a.content.size;
            const sizeB = b.content.size;

            switch (sortOrder) {
                case 'name_desc': return pathB.localeCompare(pathA);
                case 'size_asc': return sizeA - sizeB;
                case 'size_desc': return sizeB - sizeA;
                case 'name_asc': default: return pathA.localeCompare(pathB);
            }
        });

        pngGrid.innerHTML = '';
        pngGrid.style.display = 'grid';
        pngGridControls.style.display = 'flex'; // Enable controls

        // Append 'Select All' if missing
        if (!pngGridControls.contains(gridSelectAllBtn)) {
            pngGridControls.prepend(gridSelectAllBtn);
        }

        // Initialize size based on current slider value
        const scaleVal = parseInt(pngGridScale.value, 10) || 30;
        const minSize = 80;
        const maxSize = 250;
        const itemSize = minSize + (scaleVal / 100) * (maxSize - minSize);
        pngGrid.style.setProperty('--grid-item-size', `${Math.floor(itemSize)}px`);

        imageFiles.forEach(file => {
            const ext = file.path.split('.').pop().toLowerCase();
            let mimeType = `image/${ext}`;
            if (ext === 'jpg') mimeType = 'image/jpeg';

            const blob = new Blob([file.content], { type: mimeType });
            const url = URL.createObjectURL(blob);
            activeObjectUrls.push(url); // Track for cleanup

            const node = document.createElement('div');
            node.className = 'png-node';
            // Checkerboard class moved to wrapper
            node.dataset.path = file.path;

            if (selectedPaths.has(file.path)) node.classList.add('selected');

            // Wrapper for Image and Indicator
            const wrapper = document.createElement('div');
            wrapper.className = 'png-preview-wrapper';
            if (checkerboardBgCheckbox.checked) wrapper.classList.add('checkerboard-bg');

            // Image
            const img = document.createElement('img');
            img.src = url;
            img.loading = 'lazy'; // Performance

            // Selection Indicator Overlay
            const indicator = document.createElement('div');
            indicator.className = 'selection-indicator';

            wrapper.appendChild(img);
            wrapper.appendChild(indicator);

            // Filename Label
            const label = document.createElement('div');
            label.className = 'png-label';
            label.textContent = file.path.split('/').pop();
            label.title = file.path; // Tooltip for full path

            node.appendChild(label);
            node.appendChild(wrapper);

            // File Size & Type Info
            const info = document.createElement('div');
            info.className = 'png-info';
            info.textContent = formatFileSize(file.content.size);
            node.appendChild(info);

            // Click behavior: Shift, Drag, Click
            node.addEventListener('mousedown', (e) => {
                if (e.shiftKey) return; // Let click handler handle shift
                if (e.which !== 1) return; // Only Left Click

                e.preventDefault(); // Prevent text selection
                isDragging = true;

                // If the item is already selected, we might be starting a "deselect" drag.
                // However, standard behavior for unselected item is "select".
                // If item IS selected, user might want to drag-deselect OR just click to deselect.
                // Simple logic: Toggle the current one, and use THAT new state as the drag target.
                const currentState = selectedPaths.has(file.path);
                dragMode = !currentState;

                toggleFileSelection(file.path, dragMode);
                lastSelectedPath = file.path;
            });

            // Prevent native drag from interfering with our drag selection
            node.addEventListener('dragstart', (e) => {
                e.preventDefault();
            });

            node.addEventListener('mouseenter', (e) => {
                if (isDragging) {
                    toggleFileSelection(file.path, dragMode);
                    lastSelectedPath = file.path;
                }
            });

            node.addEventListener('click', (e) => {
                if (e.shiftKey && lastSelectedPath) {
                    // Range Selection
                    const allNodes = Array.from(document.querySelectorAll('.png-node'));
                    const startIdx = allNodes.findIndex(n => n.dataset.path === lastSelectedPath);
                    const endIdx = allNodes.findIndex(n => n.dataset.path === file.path);

                    if (startIdx !== -1 && endIdx !== -1) {
                        const [min, max] = [Math.min(startIdx, endIdx), Math.max(startIdx, endIdx)];
                        // Determine whether to select or deselect based on the target logic?
                        // Usually Shift+Click adds to selection (or sets selection).
                        // Let's assume Add to selection for simplicity, or match the last operation?
                        // Standard: Select everything in range.
                        for (let i = min; i <= max; i++) {
                            const path = allNodes[i].dataset.path;
                            selectedPaths.add(path);
                        }
                        updateSelectionUI();
                    }
                } else {
                    // Normal click is handled by mousedown for responsiveness, 
                    // BUT we need to update lastSelectedPath here too if mousedown didn't fire (weird case)
                    // or just ensure Shift logic has a base.
                    if (!e.shiftKey) {
                        // Mousedown already handled the toggle. Just update last path.
                        lastSelectedPath = file.path;
                    }
                }
            });

            pngGrid.appendChild(node);
        });
    }

    // --- Downloads ---
    function downloadCategory(extension, files) {
        return downloadZip(files, `${extension}_files.zip`);
    }

    function downloadAll() {
        const files = Object.entries(extractedFiles)
            .filter(([path]) => !(excludeMetaCheckbox.checked && path.endsWith('.meta')))
            .map(([path, content]) => ({ path, content }));
        return downloadZip(files, `${packageName}.zip`);
    }

    function downloadSelected() {
        const files = Object.entries(extractedFiles)
            .filter(([path]) => selectedPaths.has(path))
            .map(([path, content]) => ({ path, content }));
        if (files.length > 0) return downloadZip(files, 'selected_files.zip');
    }

    // Without the folder structure, files from different folders can share a name.
    // Number the repeats, so that none of them is lost. Windows ignores case in names.
    function uniqueName(name, usedNames) {
        const [, stem, extension] = name.match(/^(.*?)((?:\.[^./]+)?(?:\.meta)?)$/s);
        let result = name;
        for (let i = 2; usedNames.has(result.toLowerCase()); i++) {
            result = `${stem} (${i})${extension}`;
        }
        usedNames.add(result.toLowerCase());
        return result;
    }

    function downloadZip(files, filename) {
        return runTask('zipping', async (onProgress) => {
            const maintainStructure = maintainStructureCheckbox.checked;
            const total = files.reduce((sum, file) => sum + file.content.size, 0);
            const usedNames = new Set();
            const zip = new ZipBuilder();
            let bytesDone = 0;
            for (const { path, content } of files) {
                const name = maintainStructure ? path : path.split('/').pop();
                await zip.add(uniqueName(name, usedNames), content, count => {
                    bytesDone += count;
                    onProgress(bytesDone / total);
                });
            }

            const link = document.createElement('a');
            const url = URL.createObjectURL(zip.finish());
            link.href = url;
            link.download = filename;
            link.click();
            // The download has long started by then; release the archive's storage
            setTimeout(() => URL.revokeObjectURL(url), 60000);
        });
    }
});
