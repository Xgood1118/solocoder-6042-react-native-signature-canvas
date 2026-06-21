export default `
    var wrapper = document.getElementById("signature-pad"),
        clearButton = wrapper && wrapper.querySelector("[data-action=clear]"),
        saveButton = wrapper && wrapper.querySelector("[data-action=save]"),
        canvas = wrapper && wrapper.querySelector("canvas"),
        signaturePad;

    var _currentRotation = 0;

    function resizeCanvas() {
        if (!canvas || !canvas.getContext || !signaturePad) {
            return;
        }

        var context = canvas.getContext("2d");
        var ratio = Math.max(window.devicePixelRatio || 1, 1);

        var imgData = signaturePad.toData();
        var hasDrawnContent = imgData && imgData.length > 0;

        var savedRotation = _currentRotation;
        var dataURLBackup = null;
        if (hasDrawnContent) {
            try {
                dataURLBackup = canvas.toDataURL('image/png');
            } catch(e) {}
        }

        var width = canvas.clientWidth;
        var height = canvas.clientHeight;

        canvas.width = width * ratio;
        canvas.height = height * ratio;
        context.scale(ratio, ratio);

        if (dataURLBackup) {
            var restoreImg = new Image();
            restoreImg.onload = function() {
                context.globalCompositeOperation = "source-over";
                context.drawImage(restoreImg, 0, 0, width, height);
                signaturePad._isEmpty = false;
                if (savedRotation !== 0) {
                    _applyRotation(savedRotation, true, imgData);
                }
            };
            restoreImg.src = dataURLBackup;
        } else if (typeof dataURL === 'string') {
            if (!dataURL || dataURL === '') {
                window.ReactNativeWebView && window.ReactNativeWebView.postMessage("EMPTY");
            } else {
                var truncated = dataURL.length > 80 ? dataURL.substring(0, 80) + '...' : dataURL;
                try {
                    signaturePad.fromDataURL(dataURL, {}, function(err) {
                        if (err) {
                            var errMsg = 'fromDataURL failed: ' + (dataURL.substring(0, 80));
                            window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ERROR', message: errMsg }));
                        }
                    });
                } catch (e) {
                    var errMsg2 = 'fromDataURL decode failed: ' + (dataURL.substring(0, 80));
                    window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ERROR', message: errMsg2 }));
                }
            }
        }
    }

    signaturePad = new SignaturePad(canvas, {
        onBegin: () => window.ReactNativeWebView.postMessage("BEGIN"),
        onEnd: () => window.ReactNativeWebView.postMessage("END"),
        penColor: '<%penColor%>',
        backgroundColor: '<%backgroundColor%>',
        dotSize: <%dotSize%>,
        minWidth: <%minWidth%>,
        maxWidth: <%maxWidth%>,
        minDistance: <%minDistance%>,
    });

    const observer = new ResizeObserver(() => {
        resizeCanvas();
    });
    
    observer.observe(canvas);

    function clearSignature () {
        signaturePad.clear();
        dataURL='';
        _currentRotation = 0;
        window.ReactNativeWebView.postMessage("CLEAR");
    }

    function undo() {
        signaturePad.undo();
        window.ReactNativeWebView.postMessage("UNDO");
    }

    function redo() {
        signaturePad.redo();
        window.ReactNativeWebView.postMessage("REDO");
      }

    function changePenColor(color) {
        if (!signaturePad) {
            return;
        }
        signaturePad.penColor = color;
        window.ReactNativeWebView && window.ReactNativeWebView.postMessage("CHANGE_PEN");
    }

    function changePenSize(minW, maxW) {
        if (!signaturePad) {
            return;
        }
        if (typeof minW !== 'number' || typeof maxW !== 'number' || minW < 0 || maxW < minW) {
            return;
        }
        signaturePad.minWidth = minW;
        signaturePad.maxWidth = maxW;
        window.ReactNativeWebView && window.ReactNativeWebView.postMessage("CHANGE_PEN_SIZE");
    }

    function getData () {
        var data = signaturePad.toData();
        window.ReactNativeWebView.postMessage(JSON.stringify(data));
    }

    function fromData (pointGroups) {
        signaturePad.fromData(pointGroups);
        window.ReactNativeWebView.postMessage(JSON.stringify(pointGroups));
    }

    function draw() {
      signaturePad.draw();
      window.ReactNativeWebView.postMessage("DRAW");
    }

    function erase() {
      signaturePad.erase();
      window.ReactNativeWebView.postMessage("ERASE");
    }

    function _applyRotation(angle, keepHistory, existingData) {
        if (!canvas || !signaturePad) return;
        if (angle !== 0 && angle !== 90 && angle !== 180 && angle !== 270) return;

        var ctx = canvas.getContext('2d');
        var ratio = Math.max(window.devicePixelRatio || 1, 1);
        var cssW = canvas.clientWidth;
        var cssH = canvas.clientHeight;

        var prevData = existingData || signaturePad.toData();
        var hasContent = prevData && prevData.length > 0;
        var canvasImageDataURL = null;

        if (hasContent) {
            try {
                canvasImageDataURL = canvas.toDataURL('image/png');
            } catch (e) {}
        }

        var swapDims = (angle === 90 || angle === 270);
        var newCssW = swapDims ? cssH : cssW;
        var newCssH = swapDims ? cssW : cssH;

        canvas.width = newCssW * ratio;
        canvas.height = newCssH * ratio;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.scale(ratio, ratio);

        ctx.fillStyle = signaturePad.backgroundColor;
        ctx.clearRect(0, 0, newCssW, newCssH);
        ctx.fillRect(0, 0, newCssW, newCssH);

        if (canvasImageDataURL) {
            var img = new Image();
            img.onload = function() {
                ctx.save();
                ctx.globalCompositeOperation = "source-over";
                var tx = newCssW / 2;
                var ty = newCssH / 2;
                ctx.translate(tx, ty);
                ctx.rotate(angle * Math.PI / 180);
                var drawW = cssW;
                var drawH = cssH;
                ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
                ctx.restore();
                signaturePad._isEmpty = false;
            };
            img.src = canvasImageDataURL;
        }

        if (keepHistory && prevData) {
            signaturePad._data = prevData;
        } else if (prevData) {
            signaturePad._data = prevData;
        }
        signaturePad._ctx.globalCompositeOperation = signaturePad._isDrawing ? "source-over" : "destination-out";
        signaturePad._reset();
    }

    function rotateSignature(angle) {
        if (angle !== 0 && angle !== 90 && angle !== 180 && angle !== 270) {
            return;
        }
        var historySnapshot = signaturePad._history ? signaturePad._history.slice() : [];
        var dataSnapshot = signaturePad.toData();

        var delta = ((angle - _currentRotation) % 360 + 360) % 360;
        _currentRotation = angle;

        if (delta === 0) {
            window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ROTATED', angle: angle }));
            return;
        }

        _applyRotation(delta, true, dataSnapshot);

        signaturePad._history = historySnapshot;

        window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ROTATED', angle: angle }));
    }

    function cropWhitespace(url, imageType) {
        var myImage = new Image();
        myImage.crossOrigin = "Anonymous";
        var actualType = imageType || '<%imageType%>' || 'image/png';
        myImage.onload = function(){
            window.ReactNativeWebView.postMessage(removeImageBlanks(myImage, actualType));
        }
        myImage.src = url;

        function removeImageBlanks(imageObject, outType) {
            var imgWidth = imageObject.width;
            var imgHeight = imageObject.height;
            var canvas = document.createElement('canvas');
            canvas.setAttribute("width", imgWidth);
            canvas.setAttribute("height", imgHeight);
            var context = canvas.getContext('2d');
            context.drawImage(imageObject, 0, 0);

            var imageData = context.getImageData(0, 0, imgWidth, imgHeight),
                data = imageData.data,
                getRGB = function(x, y) {
                    if (x < 0 || x >= imgWidth || y < 0 || y >= imgHeight) {
                        return { red: 255, green: 255, blue: 255, opacity: 255 };
                    }
                    var offset = imgWidth * y + x;
                    return {
                        red:     data[offset * 4],
                        green:   data[offset * 4 + 1],
                        blue:    data[offset * 4 + 2],
                        opacity: data[offset * 4 + 3]
                    };
                },
                isWhite = function (rgb) {
                    return !rgb.opacity || (rgb.red > 200 && rgb.green > 200 && rgb.blue > 200);
                },
                scanY = function (fromTop) {
                    var offset = fromTop ? 1 : -1;
                    for(var y = fromTop ? 0 : imgHeight - 1; fromTop ? (y < imgHeight) : (y > -1); y += offset) {
                        for(var x = 0; x < imgWidth; x++) {
                            var rgb = getRGB(x, y);
                            if (!isWhite(rgb)) {
                                if (fromTop) {
                                    return y;
                                } else {
                                    return Math.min(y + 1, imgHeight);
                                }
                            }
                        }
                    }
                    return null;
                },
                scanX = function (fromLeft) {
                    var offset = fromLeft? 1 : -1;
                    for(var x = fromLeft ? 0 : imgWidth - 1; fromLeft ? (x < imgWidth) : (x > -1); x += offset) {
                        for(var y = 0; y < imgHeight; y++) {
                            var rgb = getRGB(x, y);
                            if (!isWhite(rgb)) {
                                if (fromLeft) {
                                    return x;
                                } else {
                                    return Math.min(x + 1, imgWidth);
                                }
                            }
                        }
                    }
                    return null;
                };

            var cropTop = scanY(true),
                cropBottom = scanY(false),
                cropLeft = scanX(true),
                cropRight = scanX(false),
                cropWidth = cropRight - cropLeft,
                cropHeight = cropBottom - cropTop;

            canvas.setAttribute("width", cropWidth);
            canvas.setAttribute("height", cropHeight);
            canvas.getContext("2d").drawImage(imageObject,
                cropLeft, cropTop, cropWidth, cropHeight,
                0, 0, cropWidth, cropHeight);

            var finalType = outType === 'image/svg+xml' ? 'image/png' : outType;
            return canvas.toDataURL(finalType);
        }
    }

    function _toPDFDataURL() {
        var imgType = 'image/png';
        var canvasDataURL = canvas.toDataURL(imgType);
        var { jsPDF } = window.jspdf;
        var pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'mm',
            format: 'a4',
            compress: true
        });

        var pageWidthMM = pdf.internal.pageSize.getWidth();
        var pageHeightMM = pdf.internal.pageSize.getHeight();
        var marginMM = 10;
        var maxWidthMM = pageWidthMM - 2 * marginMM;
        var maxHeightMM = pageHeightMM - 2 * marginMM;

        var tempImg = new Image();
        var ratio = Math.max(window.devicePixelRatio || 1, 1);
        var imgWidthPx = canvas.width / ratio;
        var imgHeightPx = canvas.height / ratio;
        var aspect = imgWidthPx / imgHeightPx;

        var drawWidthMM = maxWidthMM;
        var drawHeightMM = drawWidthMM / aspect;
        if (drawHeightMM > maxHeightMM) {
            drawHeightMM = maxHeightMM;
            drawWidthMM = drawHeightMM * aspect;
        }
        var xMM = (pageWidthMM - drawWidthMM) / 2;
        var yMM = (pageHeightMM - drawHeightMM) / 2;

        pdf.addImage(canvasDataURL, 'PNG', xMM, yMM, drawWidthMM, drawHeightMM, undefined, 'FAST');

        var raw = pdf.output('datauristring');
        return raw;
    }

    function readSignature() {
        if (!signaturePad) {
            return;
        }

        if (signaturePad.isEmpty()) {
            window.ReactNativeWebView && window.ReactNativeWebView.postMessage("EMPTY");
        } else {
            var imageType = '<%imageType%>' || 'image/png';

            if (imageType === 'application/pdf' || imageType === 'application' || imageType.indexOf('application/') === 0) {
                try {
                    var pdfDataURL = _toPDFDataURL();
                    window.ReactNativeWebView && window.ReactNativeWebView.postMessage(pdfDataURL);
                    if (autoClear === true && signaturePad) {
                        signaturePad.clear();
                    }
                    return;
                } catch (pdfErr) {
                    var fallbackURL = signaturePad.toDataURL('image/png');
                    if (trimWhitespace === true) {
                        cropWhitespace(fallbackURL, 'image/png');
                    } else {
                        window.ReactNativeWebView && window.ReactNativeWebView.postMessage(fallbackURL);
                    }
                    if (autoClear === true && signaturePad) {
                        signaturePad.clear();
                    }
                    return;
                }
            }

            var url = signaturePad.toDataURL(imageType);

            if (trimWhitespace === true) {
                cropWhitespace(url, imageType);
            } else {
                window.ReactNativeWebView && window.ReactNativeWebView.postMessage(url);
            }

            if (autoClear === true && signaturePad) {
                signaturePad.clear();
            }
        }
    }

    var autoClear = <%autoClear%>;

    var trimWhitespace = <%trimWhitespace%>;

    var dataURL = '<%dataURL%>';

    if (dataURL === '' || !dataURL) {
        window.ReactNativeWebView && window.ReactNativeWebView.postMessage('EMPTY');
    } else {
        var truncatedForMsg = dataURL.substring(0, 80);
        try {
            signaturePad.fromDataURL(dataURL, {}, function(err) {
                if (err) {
                    var msg = 'fromDataURL decode failed: ' + truncatedForMsg;
                    window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ERROR', message: msg }));
                }
            });
        } catch (syncErr) {
            var msg2 = 'fromDataURL decode failed: ' + truncatedForMsg;
            window.ReactNativeWebView && window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ERROR', message: msg2 }));
        }
    }

    if (clearButton) {
        clearButton.addEventListener("click", clearSignature);
    }

    if (saveButton) {
        saveButton.addEventListener("click", function() {
            readSignature();
            setTimeout(function() {
                getData();
            }, 10);
        });
    }
`;
