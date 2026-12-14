/* Custom Color Picker Swatch Palette & Canvas Component */
(function() {
    const DEFAULT_PRESETS = [
        { name: 'Default Green', hex: '#00401e' },
        { name: 'Default Yellow', hex: '#b1953a' }
    ];

    // Helper functions for HSV / RGB / HEX conversion
    function hexToRgb(hex) {
        hex = hex.replace(/^#/, '');
        if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
        const num = parseInt(hex, 16);
        return {
            r: (num >> 16) & 255,
            g: (num >> 8) & 255,
            b: num & 255
        };
    }

    function rgbToHex(r, g, b) {
        return "#" + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
    }

    function rgbToHsv(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        const max = Math.max(r, g, b), min = Math.min(r, g, b);
        let h, s, v = max;
        const d = max - min;
        s = max === 0 ? 0 : d / max;
        if (max === min) {
            h = 0;
        } else {
            switch (max) {
                case r: h = (g - b) / d + (g < b ? 6 : 0); break;
                case g: h = (b - r) / d + 2; break;
                case b: h = (r - g) / d + 4; break;
            }
            h /= 6;
        }
        return { h: h * 360, s: s, v: v };
    }

    function hsvToRgb(h, s, v) {
        let r, g, b;
        const i = Math.floor((h / 60) % 6);
        const f = (h / 60) - Math.floor(h / 60);
        const p = v * (1 - s);
        const q = v * (1 - f * s);
        const t = v * (1 - (1 - f) * s);
        switch (i) {
            case 0: r = v; g = t; b = p; break;
            case 1: r = q; g = v; b = p; break;
            case 2: r = p; g = v; b = t; break;
            case 3: r = p; g = q; b = v; break;
            case 4: r = t; g = p; b = v; break;
            case 5: r = v; g = p; b = q; break;
        }
        return { r: r * 255, g: g * 255, b: b * 255 };
    }

    function setupColorPicker(colorInput) {
        if (!colorInput || colorInput.dataset.pickerInitialized) return;
        colorInput.dataset.pickerInitialized = "true";

        colorInput.style.display = 'none';

        const wrapper = document.createElement('div');
        wrapper.className = 'color-picker-container';

        const paletteContainer = document.createElement('div');
        paletteContainer.className = 'preset-color-palette';

        // Add Default Green and Default Yellow swatches
        DEFAULT_PRESETS.forEach(preset => {
            const swatch = document.createElement('button');
            swatch.type = 'button';
            swatch.className = 'preset-swatch';
            swatch.style.backgroundColor = preset.hex;
            swatch.title = preset.name;
            swatch.dataset.hex = preset.hex.toLowerCase();
            swatch.innerHTML = `
                <svg class="swatch-check" viewBox="0 0 24 24">
                    <path d="M5 13l4 4L19 7" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
            `;

            swatch.addEventListener('click', (e) => {
                e.preventDefault();
                colorInput.value = preset.hex;
                colorInput.dispatchEvent(new Event('input', { bubbles: true }));
                colorInput.dispatchEvent(new Event('change', { bubbles: true }));
                updateActiveState();
            });

            paletteContainer.appendChild(swatch);
        });

        // Add Art Palette Trigger Button
        const triggerBtn = document.createElement('button');
        triggerBtn.type = 'button';
        triggerBtn.className = 'palette-trigger-btn';
        triggerBtn.title = 'Open Custom Color Canvas';
        triggerBtn.innerHTML = `
            <svg viewBox="0 0 24 24" class="palette-icon">
                <path d="M12 3c-4.97 0-9 4.03-9 9 0 4.97 4.03 9 9 9 .83 0 1.5-.67 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c2.76 0 5-2.24 5-5 0-4.42-4.03-8-9-8zm-5.5 9c-.83 0-1.5-.67-1.5-1.5S5.67 9 6.5 9 8 9.67 8 10.5 7.33 12 6.5 12zm3-4c-.83 0-1.5-.67-1.5-1.5S8.67 5 9.5 5s1.5.67 1.5 1.5S10.33 8 9.5 8zm5 0c-.83 0-1.5-.67-1.5-1.5S13.67 5 14.5 5s1.5.67 1.5 1.5S15.33 8 14.5 8zm3 4c-.83 0-1.5-.67-1.5-1.5S16.67 9 17.5 9s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/>
            </svg>
        `;

        paletteContainer.appendChild(triggerBtn);
        wrapper.appendChild(paletteContainer);

        colorInput.parentNode.insertBefore(wrapper, colorInput.nextSibling);

        // Popover 2D Color Picker Canvas Setup
        let popover = null;
        let hsv = { h: 120, s: 1, v: 0.5 };

        const updateActiveState = () => {
            const rawVal = (colorInput.value || '').trim().toLowerCase();
            let matchedPreset = false;

            paletteContainer.querySelectorAll('.preset-swatch').forEach(sw => {
                if (sw.dataset.hex && sw.dataset.hex === rawVal) {
                    sw.classList.add('active');
                    matchedPreset = true;
                } else {
                    sw.classList.remove('active');
                }
            });

            if (!matchedPreset) {
                triggerBtn.classList.add('active');
            } else {
                triggerBtn.classList.remove('active');
            }
        };

        colorInput._updateCustomColor = updateActiveState;
        colorInput.addEventListener('input', updateActiveState);
        colorInput.addEventListener('change', updateActiveState);
        updateActiveState();

        const togglePopover = () => {
            if (popover) {
                closePopover();
                return;
            }

            const rgb = hexToRgb(colorInput.value || "#00401e");
            hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);

            popover = document.createElement('div');
            popover.className = 'custom-picker-popover';

            popover.innerHTML = `
                <div class="sat-val-canvas-wrapper">
                    <canvas class="sat-val-canvas"></canvas>
                    <div class="sat-val-handle"></div>
                </div>
                <div class="hue-slider-wrapper">
                    <input type="range" class="hue-slider" min="0" max="360" value="${hsv.h}">
                </div>
                <div class="picker-hex-row">
                    <input type="text" class="picker-hex-input" value="${colorInput.value}">
                </div>
            `;

            wrapper.appendChild(popover);

            const canvas = popover.querySelector('.sat-val-canvas');
            const ctx = canvas.getContext('2d');
            const handle = popover.querySelector('.sat-val-handle');
            const hueSlider = popover.querySelector('.hue-slider');
            const hexInput = popover.querySelector('.picker-hex-input');

            canvas.width = 196;
            canvas.height = 140;

            const renderSatValCanvas = () => {
                ctx.clearRect(0, 0, canvas.width, canvas.height);

                // Base Hue
                const pureRgb = hsvToRgb(hsv.h, 1, 1);
                ctx.fillStyle = `rgb(${pureRgb.r}, ${pureRgb.g}, ${pureRgb.b})`;
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                // Saturation gradient (white -> transparent)
                const satGrad = ctx.createLinearGradient(0, 0, canvas.width, 0);
                satGrad.addColorStop(0, '#ffffff');
                satGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
                ctx.fillStyle = satGrad;
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                // Value gradient (transparent -> black)
                const valGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
                valGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
                valGrad.addColorStop(1, '#000000');
                ctx.fillStyle = valGrad;
                ctx.fillRect(0, 0, canvas.width, canvas.height);

                // Update handle position
                handle.style.left = `${hsv.s * canvas.width}px`;
                handle.style.top = `${(1 - hsv.v) * canvas.height}px`;
            };

            const applyHsvChange = () => {
                renderSatValCanvas();
                const rgb = hsvToRgb(hsv.h, hsv.s, hsv.v);
                const hex = rgbToHex(rgb.r, rgb.g, rgb.b);
                hexInput.value = hex;
                colorInput.value = hex;
                colorInput.dispatchEvent(new Event('input', { bubbles: true }));
                colorInput.dispatchEvent(new Event('change', { bubbles: true }));
            };

            let isDragging = false;
            let cachedRect = null;
            const handleSatValMove = (e) => {
                if (!cachedRect) {
                    cachedRect = canvas.getBoundingClientRect();
                }
                const x = Math.max(0, Math.min(cachedRect.width, e.clientX - cachedRect.left));
                const y = Math.max(0, Math.min(cachedRect.height, e.clientY - cachedRect.top));
                hsv.s = x / cachedRect.width;
                hsv.v = 1 - (y / cachedRect.height);
                applyHsvChange();
            };

            canvas.addEventListener('pointerdown', (e) => {
                isDragging = true;
                cachedRect = canvas.getBoundingClientRect();
                canvas.setPointerCapture(e.pointerId);
                handleSatValMove(e);
            });

            canvas.addEventListener('pointermove', (e) => {
                if (isDragging) handleSatValMove(e);
            });

            const stopDrag = () => {
                isDragging = false;
                cachedRect = null;
            };

            canvas.addEventListener('pointerup', stopDrag);
            canvas.addEventListener('pointercancel', stopDrag);

            hueSlider.addEventListener('input', () => {
                hsv.h = parseFloat(hueSlider.value);
                applyHsvChange();
            });

            hexInput.addEventListener('change', () => {
                let val = hexInput.value.trim();
                if (!val.startsWith('#')) val = '#' + val;
                if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
                    const rgb = hexToRgb(val);
                    hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
                    hueSlider.value = hsv.h;
                    applyHsvChange();
                }
            });

            renderSatValCanvas();
        };

        const closePopover = () => {
            if (popover) {
                popover.remove();
                popover = null;
            }
        };

        triggerBtn.addEventListener('click', (e) => {
            e.preventDefault();
            togglePopover();
        });

        document.addEventListener('click', (e) => {
            if (popover && !wrapper.contains(e.target)) {
                closePopover();
            }
        });
    }

    /* Custom Dropdown / Select Component */
    function setupCustomSelect(selectEl) {
        if (!selectEl) return;
        if (selectEl.dataset.customSelectInitialized) {
            if (selectEl._updateCustomSelect) selectEl._updateCustomSelect();
            return;
        }
        selectEl.dataset.customSelectInitialized = "true";

        // Hide native select
        selectEl.style.display = 'none';

        // Create custom dropdown container
        const container = document.createElement('div');
        container.className = 'custom-dropdown-container';

        // Trigger button
        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'custom-dropdown-trigger';
        trigger.setAttribute('aria-haspopup', 'listbox');
        trigger.setAttribute('aria-expanded', 'false');

        const labelSpan = document.createElement('span');
        labelSpan.className = 'custom-dropdown-label';

        const arrowSpan = document.createElement('span');
        arrowSpan.className = 'custom-dropdown-arrow';
        arrowSpan.innerHTML = `
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
        `;

        trigger.appendChild(labelSpan);
        trigger.appendChild(arrowSpan);
        container.appendChild(trigger);

        // Options dropdown list
        const menu = document.createElement('div');
        menu.className = 'custom-dropdown-menu';
        menu.setAttribute('role', 'listbox');

        const renderOptions = () => {
            menu.innerHTML = '';
            Array.from(selectEl.options).forEach(opt => {
                const item = document.createElement('div');
                item.className = 'custom-dropdown-option';
                item.setAttribute('role', 'option');
                item.dataset.value = opt.value;

                if (opt.value === selectEl.value) {
                    item.classList.add('selected');
                    item.setAttribute('aria-selected', 'true');
                    labelSpan.textContent = opt.textContent;
                } else {
                    item.setAttribute('aria-selected', 'false');
                }

                const textSpan = document.createElement('span');
                textSpan.className = 'option-text';
                textSpan.textContent = opt.textContent;

                const checkSpan = document.createElement('span');
                checkSpan.className = 'option-check';
                checkSpan.innerHTML = `
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                `;

                item.appendChild(textSpan);
                item.appendChild(checkSpan);

                item.addEventListener('click', (e) => {
                    e.stopPropagation();
                    selectEl.value = opt.value;
                    selectEl.dispatchEvent(new Event('input', { bubbles: true }));
                    selectEl.dispatchEvent(new Event('change', { bubbles: true }));
                    syncFromNative();
                    closeMenu();
                });

                menu.appendChild(item);
            });
        };

        container.appendChild(menu);
        selectEl.parentNode.insertBefore(container, selectEl.nextSibling);

        const syncFromNative = () => {
            const currentVal = selectEl.value;
            const currentOpt = Array.from(selectEl.options).find(o => o.value === currentVal) || selectEl.options[0];
            if (currentOpt) {
                labelSpan.textContent = currentOpt.textContent;
            } else {
                labelSpan.textContent = '';
            }
            menu.querySelectorAll('.custom-dropdown-option').forEach(item => {
                if (item.dataset.value === currentVal) {
                    item.classList.add('selected');
                    item.setAttribute('aria-selected', 'true');
                } else {
                    item.classList.remove('selected');
                    item.setAttribute('aria-selected', 'false');
                }
            });
        };

        selectEl._updateCustomSelect = () => {
            renderOptions();
            syncFromNative();
        };

        selectEl.addEventListener('change', syncFromNative);

        const openMenu = () => {
            document.querySelectorAll('.custom-dropdown-container.open').forEach(c => {
                if (c !== container) {
                    c.classList.remove('open');
                    const t = c.querySelector('.custom-dropdown-trigger');
                    if (t) t.setAttribute('aria-expanded', 'false');
                }
            });
            container.classList.add('open');
            trigger.setAttribute('aria-expanded', 'true');
        };

        const closeMenu = () => {
            container.classList.remove('open');
            trigger.setAttribute('aria-expanded', 'false');
        };

        const toggleMenu = () => {
            if (container.classList.contains('open')) {
                closeMenu();
            } else {
                openMenu();
            }
        };

        trigger.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleMenu();
        });

        renderOptions();
        syncFromNative();
    }

    let globalDropdownListenersBound = false;
    function ensureGlobalDropdownListeners() {
        if (globalDropdownListenersBound) return;
        globalDropdownListenersBound = true;

        document.addEventListener('click', (e) => {
            document.querySelectorAll('.custom-dropdown-container.open').forEach(container => {
                if (!container.contains(e.target)) {
                    container.classList.remove('open');
                    const t = container.querySelector('.custom-dropdown-trigger');
                    if (t) t.setAttribute('aria-expanded', 'false');
                }
            });
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.custom-dropdown-container.open').forEach(container => {
                    container.classList.remove('open');
                    const t = container.querySelector('.custom-dropdown-trigger');
                    if (t) t.setAttribute('aria-expanded', 'false');
                });
            }
        });
    }

    /* Custom Time Picker Component */
    let activeTimePopover = null;

    function closeActiveTimePopover() {
        if (!activeTimePopover) return;
        if (activeTimePopover.trigger) {
            activeTimePopover.trigger.setAttribute('aria-expanded', 'false');
            activeTimePopover.trigger.classList.remove('open');
        }
        if (activeTimePopover.el && activeTimePopover.el.parentNode) {
            activeTimePopover.el.parentNode.removeChild(activeTimePopover.el);
        }
        if (activeTimePopover.cleanup) {
            activeTimePopover.cleanup();
        }
        activeTimePopover = null;
    }

    function parse24HourTime(val) {
        if (!val || typeof val !== 'string') return null;
        const m = val.trim().match(/^(\d{1,2}):(\d{2})$/);
        if (!m) return null;
        const h24 = parseInt(m[1], 10);
        const min = parseInt(m[2], 10);
        if (h24 < 0 || h24 > 23 || min < 0 || min > 59) return null;
        const ampm = h24 >= 12 ? 'PM' : 'AM';
        let h12 = h24 % 12;
        if (h12 === 0) h12 = 12;
        return { h24, h12, min, ampm };
    }

    function to24HourTime(h12, min, ampm) {
        let h24 = h12 % 12;
        if (ampm === 'PM') h24 += 12;
        return `${String(h24).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
    }

    function formatTimeDisplay(val) {
        const parsed = parse24HourTime(val);
        if (!parsed) return '--:-- --';
        return `${String(parsed.h12).padStart(2, '0')}:${String(parsed.min).padStart(2, '0')} ${parsed.ampm}`;
    }

    function setupCustomTimePicker(timeInput) {
        if (!timeInput || timeInput.classList.contains('no-custom-time')) return;
        if (timeInput.dataset.customTimeInitialized) {
            if (timeInput._updateCustomTime) timeInput._updateCustomTime();
            return;
        }
        timeInput.dataset.customTimeInitialized = 'true';
        timeInput.style.display = 'none';

        const trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'custom-time-trigger';
        if (timeInput.classList.contains('period-time-input')) {
            trigger.classList.add('period-time-trigger');
        }
        trigger.setAttribute('aria-haspopup', 'dialog');
        trigger.setAttribute('aria-expanded', 'false');
        if (timeInput.getAttribute('aria-label')) {
            trigger.setAttribute('aria-label', timeInput.getAttribute('aria-label'));
        }

        const valueSpan = document.createElement('span');
        valueSpan.className = 'custom-time-value';

        const iconSpan = document.createElement('span');
        iconSpan.className = 'custom-time-icon';
        iconSpan.innerHTML = `
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
        `;

        trigger.appendChild(valueSpan);
        trigger.appendChild(iconSpan);
        timeInput.parentNode.insertBefore(trigger, timeInput.nextSibling);

        const syncFromNative = () => {
            valueSpan.textContent = formatTimeDisplay(timeInput.value);
        };
        timeInput._updateCustomTime = syncFromNative;
        timeInput.addEventListener('change', syncFromNative);
        timeInput.addEventListener('input', syncFromNative);
        syncFromNative();

        const openPopover = () => {
            if (activeTimePopover && activeTimePopover.trigger === trigger) {
                closeActiveTimePopover();
                return;
            }
            closeActiveTimePopover();

            const initial = parse24HourTime(timeInput.value) || { h12: 8, min: 0, ampm: 'AM' };
            let selH12 = initial.h12;
            let selMin = initial.min;
            let selAmpm = initial.ampm;

            const popover = document.createElement('div');
            popover.className = 'custom-time-popover';
            popover.setAttribute('role', 'dialog');
            popover.setAttribute('aria-label', 'Choose time');

            const cols = document.createElement('div');
            cols.className = 'ctp-columns';

            const hourCol = document.createElement('div');
            hourCol.className = 'ctp-col';
            const minCol = document.createElement('div');
            minCol.className = 'ctp-col';
            const ampmCol = document.createElement('div');
            ampmCol.className = 'ctp-col ctp-col-ampm';

            const commitTime = () => {
                const nextVal = to24HourTime(selH12, selMin, selAmpm);
                if (timeInput.value !== nextVal) {
                    timeInput.value = nextVal;
                    timeInput.dispatchEvent(new Event('input', { bubbles: true }));
                    timeInput.dispatchEvent(new Event('change', { bubbles: true }));
                }
                syncFromNative();
            };

            const hourOrder = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
            const updateActiveButtons = () => {
                hourCol.querySelectorAll('.ctp-opt').forEach(b => {
                    b.classList.toggle('is-selected', parseInt(b.dataset.val, 10) === selH12);
                });
                minCol.querySelectorAll('.ctp-opt').forEach(b => {
                    b.classList.toggle('is-selected', parseInt(b.dataset.val, 10) === selMin);
                });
                ampmCol.querySelectorAll('.ctp-opt').forEach(b => {
                    b.classList.toggle('is-selected', b.dataset.val === selAmpm);
                });
            };

            hourOrder.forEach(h => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'ctp-opt';
                btn.dataset.val = String(h);
                btn.textContent = String(h).padStart(2, '0');
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    selH12 = h;
                    updateActiveButtons();
                    commitTime();
                });
                hourCol.appendChild(btn);
            });

            for (let m = 0; m < 60; m++) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'ctp-opt';
                if (m % 5 === 0) btn.classList.add('is-step');
                btn.dataset.val = String(m);
                btn.textContent = String(m).padStart(2, '0');
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    selMin = m;
                    updateActiveButtons();
                    commitTime();
                });
                minCol.appendChild(btn);
            }

            ['AM', 'PM'].forEach(p => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'ctp-opt';
                btn.dataset.val = p;
                btn.textContent = p;
                btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    selAmpm = p;
                    updateActiveButtons();
                    commitTime();
                });
                ampmCol.appendChild(btn);
            });

            cols.appendChild(hourCol);
            cols.appendChild(minCol);
            cols.appendChild(ampmCol);

            const footer = document.createElement('div');
            footer.className = 'ctp-footer';
            const doneBtn = document.createElement('button');
            doneBtn.type = 'button';
            doneBtn.className = 'btn-primary btn-xs ctp-done-btn';
            doneBtn.textContent = 'Done';
            doneBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                commitTime();
                closeActiveTimePopover();
            });
            footer.appendChild(doneBtn);

            popover.appendChild(cols);
            popover.appendChild(footer);
            updateActiveButtons();

            document.body.appendChild(popover);
            trigger.setAttribute('aria-expanded', 'true');
            trigger.classList.add('open');

            const positionPopover = () => {
                const rect = trigger.getBoundingClientRect();
                const popRect = popover.getBoundingClientRect();
                const margin = 8;
                let left = rect.left;
                if (left + popRect.width > window.innerWidth - margin) {
                    left = Math.max(margin, window.innerWidth - popRect.width - margin);
                }
                let top = rect.bottom + 6;
                if (top + popRect.height > window.innerHeight - margin && rect.top - popRect.height - 6 > margin) {
                    top = rect.top - popRect.height - 6;
                }
                popover.style.left = `${Math.round(left)}px`;
                popover.style.top = `${Math.round(top)}px`;
            };
            positionPopover();

            // Scroll selected hour and minute into view
            const selHourBtn = hourCol.querySelector('.ctp-opt.is-selected');
            const selMinBtn = minCol.querySelector('.ctp-opt.is-selected');
            if (selHourBtn) selHourBtn.scrollIntoView({ block: 'center' });
            if (selMinBtn) selMinBtn.scrollIntoView({ block: 'center' });

            const onDocPointerDown = (e) => {
                if (!popover.contains(e.target) && !trigger.contains(e.target)) {
                    closeActiveTimePopover();
                }
            };
            const onDocKeyDown = (e) => {
                if (e.key === 'Escape') {
                    closeActiveTimePopover();
                    trigger.focus();
                }
            };
            const onResize = () => closeActiveTimePopover();

            setTimeout(() => {
                document.addEventListener('pointerdown', onDocPointerDown);
                document.addEventListener('keydown', onDocKeyDown);
                window.addEventListener('resize', onResize);
            }, 0);

            activeTimePopover = {
                trigger,
                el: popover,
                cleanup: () => {
                    document.removeEventListener('pointerdown', onDocPointerDown);
                    document.removeEventListener('keydown', onDocKeyDown);
                    window.removeEventListener('resize', onResize);
                }
            };
        };

        trigger.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            openPopover();
        });
    }

    function enhanceAllCustomUi(root = document) {
        ensureGlobalDropdownListeners();
        const colorInputs = root.querySelectorAll('input[type="color"]');
        colorInputs.forEach(input => setupColorPicker(input));

        const selects = root.querySelectorAll('select:not(.no-custom-select)');
        selects.forEach(select => setupCustomSelect(select));

        const timeInputs = root.querySelectorAll('input[type="time"]:not(.no-custom-time)');
        timeInputs.forEach(input => setupCustomTimePicker(input));
    }

    window.enhanceAllCustomUi = enhanceAllCustomUi;

    document.addEventListener('DOMContentLoaded', () => {
        enhanceAllCustomUi();
    });
})();
