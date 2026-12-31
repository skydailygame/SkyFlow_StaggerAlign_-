{
    function buildSkyflowTimelineHelper(thisObj) {
        var idx0 = 0;
        var idx1 = 1;

        var THEME = {
            bgMain:     [0.078, 0.094, 0.122, 1],
            btnBg:      [0.137, 0.165, 0.204, 1],
            btnHover:   [0.180, 0.220, 0.275, 1],
            btnPressed: [0.060, 0.360, 0.440, 1],
            btnActive:  [0.080, 0.220, 0.260, 1],
            borderDark: [0.220, 0.260, 0.320, 1],
            cyan:       [0.000, 0.847, 1.000, 1],
            textWhite:  [0.920, 0.940, 0.960, 1],
            textMuted:  [0.450, 0.500, 0.580, 1]
        };

        var win = (thisObj instanceof Panel) ? thisObj : new Window("palette", "SKYFLOW // 時間軸小幫手", undefined, {resizeable: true});
        win.orientation = "column";
        win.alignChildren = ["fill", "top"];
        win.spacing = 7;
        win.margins = 10;

        win.graphics.backgroundColor = win.graphics.newBrush(win.graphics.BrushType.SOLID_COLOR, THEME.bgMain);

        var statusTextControl = null;
        function setStatus(msg) {
            if (statusTextControl) {
                statusTextControl.text = msg;
            }
        }

        function createCyberButton(parent, label, options) {
            options = options || {};
            var isHighlight = options.highlight || false;
            var height = options.height || 26;
            
            var btn = parent.add("button", undefined, label);
            btn.preferredSize.height = height;
            btn.preferredSize.width = options.width ? options.width : 20;
            btn.isHovered = false;
            btn.isPressed = false;
            btn.isSelected = options.selected || false;

            btn.onDraw = function() {
                var g = this.graphics;
                var w = this.size[idx0];
                var h = this.size[idx1];

                var bgCol = THEME.btnBg;
                if (this.isPressed) bgCol = THEME.btnPressed;
                else if (this.isSelected) bgCol = THEME.btnActive;
                else if (this.isHovered) bgCol = THEME.btnHover;

                g.rectPath(0, 0, w, h);
                g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, bgCol));

                var borderCol = (isHighlight || this.isSelected || this.isPressed) ? THEME.cyan : THEME.borderDark;
                var lineWidth = (isHighlight || this.isSelected || this.isPressed) ? 2 : 1;
                g.rectPath(lineWidth / 2, lineWidth / 2, w - lineWidth, h - lineWidth);
                g.strokePath(g.newPen(g.PenType.SOLID_COLOR, borderCol, lineWidth));

                var txtCol = (isHighlight || this.isPressed) ? THEME.cyan : THEME.textWhite;
                var textPen = g.newPen(g.PenType.SOLID_COLOR, txtCol, 1);
                var textSize = g.measureString(this.text);
                var tx = (w - textSize[idx0]) / 2;
                var ty = (h - textSize[idx1]) / 2;
                g.drawString(this.text, textPen, tx, ty);
            };

            btn.addEventListener("mouseover", function() { this.isHovered = true; this.notify("onDraw"); });
            btn.addEventListener("mouseout",  function() { this.isHovered = false; this.isPressed = false; this.notify("onDraw"); });
            btn.addEventListener("mousedown", function() { this.isPressed = true; this.notify("onDraw"); });
            btn.addEventListener("mouseup",   function() { this.isPressed = false; this.notify("onDraw"); });

            return btn;
        }


        function createSectionHeader(parent, text) {
            var grp = parent.add("group");
            grp.alignment = ["center", "top"];
            grp.margins = new Array(0, 3, 0, 0);
            var st = grp.add("statictext", undefined, text);
            st.graphics.foregroundColor = st.graphics.newPen(st.graphics.PenType.SOLID_COLOR, THEME.cyan, 1);
            return st;
        }
        var orderModes = ["依滑鼠點選順序", "由上而下 (圖層順序)", "由下而上 (反向階梯)", "隨機打亂 (Random)"];
        var currentOrderIdx = 0;

        var btnOrderMode = createCyberButton(win, "◈ 順序：" + orderModes[currentOrderIdx], { highlight: true, height: 28, width: 250 });
        btnOrderMode.onClick = function() {
            currentOrderIdx = (currentOrderIdx + 1) % orderModes.length;
            this.text = "◈ 順序：" + orderModes[currentOrderIdx];
            this.notify("onDraw");
            setStatus("切換模式 // " + orderModes[currentOrderIdx]);
        };

        createSectionHeader(win, "STAGGER // 階梯錯位、隨機與對齊");

        var stepRow = win.add("group");
        stepRow.orientation = "row";
        stepRow.alignChildren = ["fill", "center"];
        stepRow.spacing = 4;

        var lblStep = stepRow.add("statictext", undefined, "間隔(F):");
        lblStep.graphics.foregroundColor = lblStep.graphics.newPen(lblStep.graphics.PenType.SOLID_COLOR, THEME.textWhite, 1);

        var btnMinus = createCyberButton(stepRow, "－", { height: 24, width: 32 });
        var stepInput = stepRow.add("edittext", undefined, "3");
        stepInput.preferredSize.width = 45;
        stepInput.justify = "center";
        var btnPlus = createCyberButton(stepRow, "＋", { height: 24, width: 32 });

        var presetRow = win.add("group");
        presetRow.orientation = "row";
        presetRow.alignChildren = ["fill", "center"];
        presetRow.spacing = 3;

        var presets = new Array(1, 2, 3, 5, 10, 15);
        for (var p = 0; p < presets.length; p++) {
            (function(val) {
                var pBtn = createCyberButton(presetRow, val + "F", { height: 22, width: 38 });
                pBtn.onClick = function() {
                    stepInput.text = val.toString();
                    runSmartStagger(val);
                };
            })(presets[p]);
        }

        var layerActionRow = win.add("group");
        layerActionRow.orientation = "row";
        layerActionRow.alignChildren = ["fill", "center"];
        layerActionRow.spacing = 5;

        var btnApplyStagger    = createCyberButton(layerActionRow, "▤ 圖層階梯錯位", { height: 26, width: 122 });
        var btnApplyKeyStagger = createCyberButton(layerActionRow, "⚡ 影格階梯錯位", { height: 26, width: 122 });

        var layerRandomRow = win.add("group");
        layerRandomRow.orientation = "row";
        layerRandomRow.alignChildren = ["fill", "center"];
        layerRandomRow.spacing = 5;

        var btnRandomScatter = createCyberButton(layerRandomRow, "⚄ 隨機散佈錯位", { height: 24, width: 122 });
        var btnResetLayers   = createCyberButton(layerRandomRow, "↺ 圖層回歸對齊", { height: 24, width: 122 });

        createSectionHeader(win, "SPACING // 關鍵影格固定間距調整");

        var keySpaceRow = win.add("group");
        keySpaceRow.orientation = "row";
        keySpaceRow.alignChildren = ["fill", "center"];
        keySpaceRow.spacing = 4;

        var lblKeySpace = keySpaceRow.add("statictext", undefined, "影格距:");
        lblKeySpace.graphics.foregroundColor = lblKeySpace.graphics.newPen(lblKeySpace.graphics.PenType.SOLID_COLOR, THEME.textWhite, 1);

        var btnKeyMinus = createCyberButton(keySpaceRow, "－", { height: 24, width: 28 });
        var keySpaceInput = keySpaceRow.add("edittext", undefined, "10");
        keySpaceInput.preferredSize.width = 40;
        keySpaceInput.justify = "center";
        var btnKeyPlus = createCyberButton(keySpaceRow, "＋", { height: 24, width: 28 });
        var btnApplyKeySpace = createCyberButton(keySpaceRow, "套用間距", { height: 24, width: 72 });

        var keyPresetRow = win.add("group");
        keyPresetRow.orientation = "row";
        keyPresetRow.alignChildren = ["fill", "center"];
        keyPresetRow.spacing = 3;

        var keyPresets = new Array(5, 10, 15, 20, 30);
        for (var kp = 0; kp < keyPresets.length; kp++) {
            (function(val) {
                var kpBtn = createCyberButton(keyPresetRow, val + "F", { height: 22, width: 47 });
                kpBtn.onClick = function() {
                    keySpaceInput.text = val.toString();
                    runKeySpacing(val);
                };
            })(keyPresets[kp]);
        }

        createSectionHeader(win, "KEYFRAME // 影格無損對齊與反轉");

        var alignRow1 = win.add("group");
        alignRow1.orientation = "row";
        alignRow1.alignChildren = ["fill", "center"];
        alignRow1.spacing = 5;

        var btnAlignCTI   = createCyberButton(alignRow1, "⧖ 對齊指針", { height: 26, width: 122 });
        var btnAlignFirst = createCyberButton(alignRow1, "⇤ 向左對齊", { height: 26, width: 122 });

        var alignRow2 = win.add("group");
        alignRow2.orientation = "row";
        alignRow2.alignChildren = ["fill", "center"];
        alignRow2.spacing = 5;

        var btnAlignIn    = createCyberButton(alignRow2, "◈ 對齊圖層起點", { height: 26, width: 122 });
        var btnReverseKey = createCyberButton(alignRow2, "⇄ 影格鏡像反轉", { height: 26, width: 122 });

        var statusGrp = win.add("group");
        statusGrp.alignment = ["fill", "top"];
        statusGrp.margins = new Array(0, 4, 0, 1);
        statusTextControl = statusGrp.add("statictext", undefined, "系統待命中");
        statusTextControl.alignment = ["fill", "center"];
        statusTextControl.justify = "center";
        statusTextControl.graphics.foregroundColor = statusTextControl.graphics.newPen(statusTextControl.graphics.PenType.SOLID_COLOR, THEME.cyan, 1);

        var footerGrp = win.add("group");
        footerGrp.alignment = ["center", "bottom"];
        var footerText = footerGrp.add("statictext", undefined, "DESIGNED BY SKYDAILYGAME");
        footerText.graphics.foregroundColor = footerText.graphics.newPen(footerText.graphics.PenType.SOLID_COLOR, THEME.textMuted, 1);
        function getOrderedLayers(layers) {
            var targetLayers = layers.slice(idx0);
            if (currentOrderIdx === 1) {
                targetLayers.sort(function(a, b) { return a.index - b.index; });
            } else if (currentOrderIdx === 2) {
                targetLayers.sort(function(a, b) { return b.index - a.index; });
            } else if (currentOrderIdx === 3) {
                for (var i = targetLayers.length - 1; i > 0; i--) {
                    var j = Math.floor(Math.random() * (i + 1));
                    var temp = targetLayers[i];
                    targetLayers[i] = targetLayers[j];
                    targetLayers[j] = temp;
                }
            }
            return targetLayers;
        }

        function runLayerStagger(overrideFrames) {
            var comp = app.project.activeItem;
            if (!(comp instanceof CompItem)) { setStatus("錯誤 // 請先開啟合成"); return; }
            var layers = comp.selectedLayers;
            if (layers.length < 2) { setStatus("提示 // 請至少選取 2 個圖層"); return; }

            var stepFrames = (overrideFrames !== undefined) ? overrideFrames : parseFloat(stepInput.text);
            if (isNaN(stepFrames)) { setStatus("錯誤 // 請輸入有效數字"); return; }

            app.beginUndoGroup(stepFrames === 0 ? "SKYFLOW - 圖層回歸對齊" : "SKYFLOW - 圖層階梯錯位");

            var baseInPoint = layers[idx0].inPoint;
            for (var m = 1; m < layers.length; m++) {
                if (layers[m].inPoint < baseInPoint) {
                    baseInPoint = layers[m].inPoint;
                }
            }

            var targetLayers = (stepFrames === 0) ? layers : getOrderedLayers(layers);
            var frameDuration = comp.frameDuration;

            for (var i = 0; i < targetLayers.length; i++) {
                var targetIn = baseInPoint + (i * stepFrames * frameDuration);
                var delta = targetIn - targetLayers[i].inPoint;
                targetLayers[i].startTime += delta;
            }

            app.endUndoGroup();
            if (stepFrames === 0) {
                setStatus("完成 // 已回歸對齊 " + targetLayers.length + " 個圖層");
            } else {
                setStatus("完成 // 圖層錯位 " + targetLayers.length + " 層 (" + stepFrames + "F)");
            }
        }

        function runKeyframeStagger(overrideFrames) {
            var comp = app.project.activeItem;
            if (!(comp instanceof CompItem)) { setStatus("錯誤 // 請先開啟合成"); return; }
            var layers = comp.selectedLayers;
            if (layers.length < 2) { setStatus("提示 // 請在 2 個以上圖層圈選影格"); return; }

            var stepFrames = (overrideFrames !== undefined) ? overrideFrames : parseFloat(stepInput.text);
            if (isNaN(stepFrames)) { setStatus("錯誤 // 請輸入有效數字"); return; }

            var orderedLayers = getOrderedLayers(layers);
            var layerKeyGroups = new Array();
            var globalMinKeyTime = Infinity;

            for (var i = 0; i < orderedLayers.length; i++) {
                var lyr = orderedLayers[i];
                var props = lyr.selectedProperties;
                var propList = new Array();
                var layerEarliestTime = Infinity;

                for (var j = 0; j < props.length; j++) {
                    var prop = props[j];
                    if (prop.propertyType === PropertyType.PROPERTY && prop.selectedKeys.length > 0) {
                        var keys = prop.selectedKeys.slice(idx0).sort(function(a, b) { return a - b; });
                        var firstT = prop.keyTime(keys[idx0]);
                        if (firstT < layerEarliestTime) layerEarliestTime = firstT;
                        propList.push({ prop: prop, keys: keys });
                    }
                }

                if (propList.length > 0) {
                    if (layerEarliestTime < globalMinKeyTime) globalMinKeyTime = layerEarliestTime;
                    layerKeyGroups.push({
                        layer: lyr,
                        propList: propList,
                        earliestTime: layerEarliestTime
                    });
                }
            }

            if (layerKeyGroups.length < 2) {
                setStatus("提示 // 需在至少 2 個圖層上選取關鍵影格");
                return;
            }

            app.beginUndoGroup("SKYFLOW - 關鍵影格階梯錯位");
            var frameDuration = comp.frameDuration;
            var selectionQueue = new Array();

            for (var g = 0; g < layerKeyGroups.length; g++) {
                var group = layerKeyGroups[g];
                var targetStartTime = globalMinKeyTime + (g * stepFrames * frameDuration);
                var deltaTime = targetStartTime - group.earliestTime;

                for (var p = 0; p < group.propList.length; p++) {
                    var prop = group.propList[p].prop;
                    var keys = group.propList[p].keys;

                    var backupList = new Array();
                    for (var k = 0; k < keys.length; k++) {
                        backupList.push(captureKeyData(prop, keys[k]));
                    }

                    for (var d = keys.length - 1; d >= 0; d--) {
                        prop.removeKey(keys[d]);
                    }

                    for (var n = 0; n < backupList.length; n++) {
                        var newTime = backupList[n].time + deltaTime;
                        applyKeyData(prop, newTime, backupList[n], false, selectionQueue);
                    }
                }
            }

            restoreAllSelections(selectionQueue);
            app.endUndoGroup();
            setStatus("完成 // 影格錯位 " + layerKeyGroups.length + " 層 (" + stepFrames + "F)");
        }
        function runSmartStagger(overrideFrames) {
            var comp = app.project.activeItem;
            if (!(comp instanceof CompItem)) { setStatus("錯誤 // 請先開啟合成"); return; }
            var keyData = getSelectedKeysInfo(comp);
            if (keyData.length > 0) {
                runKeyframeStagger(overrideFrames);
            } else {
                runLayerStagger(overrideFrames);
            }
        }

        btnRandomScatter.onClick = function() {
            var comp = app.project.activeItem;
            if (!(comp instanceof CompItem)) { setStatus("錯誤 // 請先開啟合成"); return; }
            var layers = comp.selectedLayers;
            if (layers.length < 2) { setStatus("提示 // 請至少選取 2 個圖層"); return; }

            var stepFrames = Math.abs(parseFloat(stepInput.text)) || 3;
            var maxRangeFrames = stepFrames * layers.length;

            app.beginUndoGroup("SKYFLOW - 隨機散佈錯位");

            var baseInPoint = layers[idx0].inPoint;
            for (var m = 1; m < layers.length; m++) {
                if (layers[m].inPoint < baseInPoint) {
                    baseInPoint = layers[m].inPoint;
                }
            }

            // 先產生所有圖層的隨機偏移量，並找出最小值
            var offsets = new Array();
            var minOffset = Infinity;
            for (var r = 0; r < layers.length; r++) {
                var randVal = Math.floor(Math.random() * (maxRangeFrames + 1));
                offsets.push(randVal);
                if (randVal < minOffset) minOffset = randVal;
            }

            // 減去 minOffset，確保每次至少有一個圖層錨定在原本的 baseInPoint，不會越按越往後退
            var frameDuration = comp.frameDuration;
            for (var i = 0; i < layers.length; i++) {
                var normalizedOffset = offsets[i] - minOffset;
                var targetIn = baseInPoint + (normalizedOffset * frameDuration);
                layers[i].startTime += (targetIn - layers[i].inPoint);
            }

            app.endUndoGroup();
            setStatus("隨機散佈 // 範圍 0~" + maxRangeFrames + "F");
        };


        btnApplyStagger.onClick    = function() { runLayerStagger(); };
        btnApplyKeyStagger.onClick = function() { runKeyframeStagger(); };
        btnResetLayers.onClick     = function() { runLayerStagger(0); };

        btnMinus.onClick = function() {
            var val = (parseFloat(stepInput.text) || 0) - 1;
            stepInput.text = val.toString();
            runSmartStagger(val);
        };

        btnPlus.onClick = function() {
            var val = (parseFloat(stepInput.text) || 0) + 1;
            stepInput.text = val.toString();
            runSmartStagger(val);
        };

        function captureKeyData(prop, keyIndex) {
            var isSpatial = (prop.propertyValueType === PropertyValueType.TwoD_SPATIAL || prop.propertyValueType === PropertyValueType.ThreeD_SPATIAL);
            return {
                time: prop.keyTime(keyIndex),
                val: prop.keyValue(keyIndex),
                inInterp: prop.keyInInterpolationType(keyIndex),
                outInterp: prop.keyOutInterpolationType(keyIndex),
                inEase: prop.keyInTemporalEase(keyIndex),
                outEase: prop.keyOutTemporalEase(keyIndex),
                isSpatial: isSpatial,
                inSpatialTangent: isSpatial ? prop.keyInSpatialTangent(keyIndex) : null,
                outSpatialTangent: isSpatial ? prop.keyOutSpatialTangent(keyIndex) : null,
                roving: isSpatial ? prop.keyRoving(keyIndex) : false,
                autoBezier: prop.keyTemporalAutoBezier(keyIndex),
                continuous: prop.keyTemporalContinuous(keyIndex)
            };
        }

        function applyKeyData(prop, newTime, data, isReversed, selectionQueue) {
            var newKeyIndex = prop.addKey(newTime);
            prop.setValueAtKey(newKeyIndex, data.val);
            
            if (data.isSpatial) {
                if (isReversed) {
                    prop.setSpatialTangentsAtKey(newKeyIndex, data.outSpatialTangent, data.inSpatialTangent);
                } else {
                    prop.setSpatialTangentsAtKey(newKeyIndex, data.inSpatialTangent, data.outSpatialTangent);
                }
                prop.setRovingAtKey(newKeyIndex, data.roving);
            }
            
            prop.setTemporalContinuousAtKey(newKeyIndex, data.continuous);
            prop.setTemporalAutoBezierAtKey(newKeyIndex, data.autoBezier);
            
            if (isReversed) {
                prop.setTemporalEaseAtKey(newKeyIndex, data.outEase, data.inEase);
                prop.setInterpolationTypeAtKey(newKeyIndex, data.outInterp, data.inInterp);
            } else {
                prop.setTemporalEaseAtKey(newKeyIndex, data.inEase, data.outEase);
                prop.setInterpolationTypeAtKey(newKeyIndex, data.inInterp, data.outInterp);
            }

            if (selectionQueue) {
                selectionQueue.push({ prop: prop, time: newTime });
            }
        }

        function restoreAllSelections(selectionQueue) {
            if (!selectionQueue || selectionQueue.length === 0) return;
            for (var i = 0; i < selectionQueue.length; i++) {
                var item = selectionQueue[i];
                var idx = item.prop.nearestKeyIndex(item.time);
                if (idx > 0 && Math.abs(item.prop.keyTime(idx) - item.time) < 0.001) {
                    item.prop.setSelectedAtKey(idx, true);
                }
            }
        }

        function moveKeyframe(prop, keyIndex, newTime, selectionQueue) {
            var oldTime = prop.keyTime(keyIndex);
            var data = captureKeyData(prop, keyIndex);
            if (Math.abs(oldTime - newTime) >= 0.0001) {
                prop.removeKey(keyIndex);
                applyKeyData(prop, newTime, data, false, selectionQueue);
            } else if (selectionQueue) {
                selectionQueue.push({ prop: prop, time: oldTime });
            }
        }

        function getSelectedKeysInfo(comp) {
            var list = new Array();
            var layers = comp.selectedLayers;
            for (var i = 0; i < layers.length; i++) {
                var props = layers[i].selectedProperties;
                for (var j = 0; j < props.length; j++) {
                    var prop = props[j];
                    if (prop.propertyType === PropertyType.PROPERTY && prop.selectedKeys.length > 0) {
                        var keys = prop.selectedKeys.slice(idx0).sort(function(a, b) { return a - b; });
                        list.push({ layer: layers[i], prop: prop, keys: keys });
                    }
                }
            }
            return list;
        }
        function runKeySpacing(overrideFrames) {
            var comp = app.project.activeItem;
            if (!(comp instanceof CompItem)) { setStatus("錯誤 // 請先開啟合成"); return; }
            
            var spaceFrames = (overrideFrames !== undefined) ? overrideFrames : parseFloat(keySpaceInput.text);
            if (isNaN(spaceFrames) || spaceFrames < 0) { setStatus("錯誤 // 間距需大於等於 0"); return; }

            var keyData = getSelectedKeysInfo(comp);
            if (keyData.length === 0) { setStatus("提示 // 請圈選至少 2 顆關鍵影格"); return; }

            app.beginUndoGroup("SKYFLOW - 調整關鍵影格間距");
            var frameDuration = comp.frameDuration;
            var modifiedProps = 0;
            var selectionQueue = new Array();

            for (var i = 0; i < keyData.length; i++) {
                var prop = keyData[i].prop;
                var keys = keyData[i].keys;
                if (keys.length < 2) continue;

                var backupList = new Array();
                for (var k = 0; k < keys.length; k++) {
                    backupList.push(captureKeyData(prop, keys[k]));
                }

                for (var d = keys.length - 1; d >= 0; d--) {
                    prop.removeKey(keys[d]);
                }

                var baseTime = backupList[idx0].time;
                for (var n = 0; n < backupList.length; n++) {
                    var targetTime = baseTime + (n * spaceFrames * frameDuration);
                    applyKeyData(prop, targetTime, backupList[n], false, selectionQueue);
                }
                modifiedProps++;
            }

            restoreAllSelections(selectionQueue);
            app.endUndoGroup();

            if (modifiedProps === 0) {
                setStatus("提示 // 單一屬性需選取 2 顆以上影格");
            } else {
                setStatus("完成 // 已將 " + modifiedProps + " 組動畫設為 " + spaceFrames + "F 間距");
            }
        }

        btnApplyKeySpace.onClick = function() { runKeySpacing(); };
        btnKeyMinus.onClick = function() {
            var val = Math.max(1, (parseFloat(keySpaceInput.text) || 1) - 1);
            keySpaceInput.text = val.toString();
            runKeySpacing(val);
        };
        btnKeyPlus.onClick = function() {
            var val = (parseFloat(keySpaceInput.text) || 0) + 1;
            keySpaceInput.text = val.toString();
            runKeySpacing(val);
        };

        btnReverseKey.onClick = function() {
            var comp = app.project.activeItem;
            if (!(comp instanceof CompItem)) { setStatus("錯誤 // 請先開啟合成"); return; }
            var keyData = getSelectedKeysInfo(comp);
            if (keyData.length === 0) { setStatus("提示 // 請先圈選要反轉的影格"); return; }

            app.beginUndoGroup("SKYFLOW - 關鍵影格鏡像反轉");
            var reversedGroups = 0;
            var selectionQueue = new Array();

            for (var i = 0; i < keyData.length; i++) {
                var prop = keyData[i].prop;
                var keys = keyData[i].keys;
                if (keys.length < 2) continue;

                var backupList = new Array();
                for (var k = 0; k < keys.length; k++) {
                    backupList.push(captureKeyData(prop, keys[k]));
                }

                var minTime = backupList[idx0].time;
                var maxTime = backupList[backupList.length - 1].time;

                for (var d = keys.length - 1; d >= 0; d--) {
                    prop.removeKey(keys[d]);
                }

                for (var n = backupList.length - 1; n >= 0; n--) {
                    var mirroredTime = minTime + (maxTime - backupList[n].time);
                    applyKeyData(prop, mirroredTime, backupList[n], true, selectionQueue);
                }
                reversedGroups++;
            }

            restoreAllSelections(selectionQueue);
            app.endUndoGroup();

            if (reversedGroups === 0) {
                setStatus("提示 // 單一屬性需選取 2 顆以上影格");
            } else {
                setStatus("反轉完成 // 已鏡像反轉 " + reversedGroups + " 組影格");
            }
        };

        btnAlignCTI.onClick = function() {
            var comp = app.project.activeItem;
            if (!(comp instanceof CompItem)) return;
            var keyData = getSelectedKeysInfo(comp);
            if (keyData.length === 0) { setStatus("提示 // 請先圈選要對齊的影格"); return; }

            app.beginUndoGroup("SKYFLOW - 影格對齊指針");
            var targetTime = comp.time;
            var count = 0;
            var selectionQueue = new Array();

            for (var i = 0; i < keyData.length; i++) {
                var keys = keyData[i].keys;
                for (var k = keys.length - 1; k >= 0; k--) {
                    moveKeyframe(keyData[i].prop, keys[k], targetTime, selectionQueue);
                    count++;
                }
            }

            restoreAllSelections(selectionQueue);
            app.endUndoGroup();
            setStatus("對齊完成 // 已同步 " + count + " 個影格至指針");
        };

        btnAlignFirst.onClick = function() {
            var comp = app.project.activeItem;
            if (!(comp instanceof CompItem)) return;
            var keyData = getSelectedKeysInfo(comp);
            if (keyData.length === 0) { setStatus("提示 // 請先圈選要對齊的影格"); return; }

            var minTime = Infinity;
            for (var i = 0; i < keyData.length; i++) {
                var keys = keyData[i].keys;
                for (var k = 0; k < keys.length; k++) {
                    var t = keyData[i].prop.keyTime(keys[k]);
                    if (t < minTime) minTime = t;
                }
            }

            app.beginUndoGroup("SKYFLOW - 影格向左對齊");
            var count = 0;
            var selectionQueue = new Array();

            for (var i = 0; i < keyData.length; i++) {
                var keys = keyData[i].keys;
                for (var k = keys.length - 1; k >= 0; k--) {
                    moveKeyframe(keyData[i].prop, keys[k], minTime, selectionQueue);
                    count++;
                }
            }

            restoreAllSelections(selectionQueue);
            app.endUndoGroup();
            setStatus("對齊完成 // 已向左對齊 " + count + " 個影格");
        };

        btnAlignIn.onClick = function() {
            var comp = app.project.activeItem;
            if (!(comp instanceof CompItem)) return;
            var keyData = getSelectedKeysInfo(comp);
            if (keyData.length === 0) { setStatus("提示 // 請先圈選要對齊的影格"); return; }

            app.beginUndoGroup("SKYFLOW - 影格對齊圖層起點");
            var count = 0;
            var selectionQueue = new Array();

            for (var i = 0; i < keyData.length; i++) {
                var layerInTime = keyData[i].layer.inPoint;
                var keys = keyData[i].keys;
                for (var k = keys.length - 1; k >= 0; k--) {
                    moveKeyframe(keyData[i].prop, keys[k], layerInTime, selectionQueue);
                    count++;
                }
            }

            restoreAllSelections(selectionQueue);
            app.endUndoGroup();
            setStatus("對齊完成 // 已貼齊各自圖層起點");
        };

        win.layout.layout(true);
        win.onResizing = win.onResize = function() { this.layout.resize(); };
        return win;
    }

    var mySkyflowPal = buildSkyflowTimelineHelper(this);
    if (mySkyflowPal instanceof Window) {
        mySkyflowPal.center();
        mySkyflowPal.show();
    }
}
