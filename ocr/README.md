# Smart Check OCR

Local runtime distribution files. Tesseract.js 6.0.1, tesseract.js-core
6.0.0 and language packages @tesseract.js-data/{eng,rus,uzb,uzb_cyrl}
1.0.0, 4.0.0_best_int. The Apache 2.0 licenses and upstream bundle notices
are included. [Training data](https://tesseract-ocr.github.io/tessdoc/Data-Files).
The models keep gzip-compressed bytes under the .traineddata extension.
Tesseract detects the gzip signature, and Android packaging preserves the
file names. No image or OCR result is sent to a server.
