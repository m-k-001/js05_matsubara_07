// **********************************
// 変数設定とオブジェクト
// ・カメラ映像と合成するためのポケモン画像の変数
// ・アングル設定変数
// ・アングル設定オブジェクト
// ・画角設定オブジェクト
// ・カメラ映像の受け皿変数
// ・合体映像を映す変数
// ・Canvasに絵を描くための変数
// ・描画ループをあとで止めるための管理番号変数
// ・録画機本体を入れる箱の変数
// ・録画データの破片を溜める空の配列
// ・動画の形式の変数
// ・保存ファイル名の拡張子の変数
// ・撮影の進行状況を覚えておく変数 最初は 0 番目の【準備】からスタート
// ・撮影の進行状況を覚えておく変数 カウントダウン中のボタン連打を防ぐ鍵
// ・撮影の進行状況を覚えておく変数 setInterval の時計を止めるための管理番号
// ・WebPを動画撮影時もアニメーションさせるための変数
// **********************************


// カメラ映像と合成するためのポケモン画像の変数---------
let pokemonSpriteImg = null;
// --------------------------------

// アングル設定変数-----------------------
let selectedAngle = "";
// -------------------------------------

// アングル設定オブジェクト---------------------
const CAMERAWORK_RECIPES = {
    forward: {
        title: "ゆっくり前進",
        description: "ポケモンの背中を追いかけながら、ゆっくり歩こう",
        steps: [
            " 撮影は全部で３回（各３秒）/ 最初は、ゆっくり前に歩きながら前方を撮影",
            "【1/3】3秒 ゆっくり前に歩きながら、前方を撮影",
            "【2/3】3秒 地面を撮影",
            "【3/3】3秒 再び、ゆっくり前に歩きながら、前方を撮影"
        ],
        duration: [0, 3, 3, 3]
    },
    tilt_up: {
        title: "観察",
        description: "ポケモンと色々なものを観察しましょう",
        steps: [
            "【撮影は全部で３回（各３秒）/ 最初は、対象物の全体をロングで",
            "【1/3】3秒 対象物の全体をロングで",
            "【2/3】3秒 対象物の特徴的な部分を左側からミドルで",
            "【3/3】3秒 対象物の特徴的な部分を右側からガン寄りで"
        ],
        duration: [0, 3, 3, 3]
    }
};
// --------------------------------------------



// 画角設定オブジェクト--------------------------------------
const QUALITY_SETTINGS = {
    high: { width: 1920, height: 1080 }, // 大（フルHD）
    medium: { width: 1280, height: 720 },  // 中（HD・バランス◎）
    low: { width: 640, height: 360 }   // 小（軽量・長回し向け）
};
// ---------------------------------------------------------------



// カメラ映像の受け皿------------------------
const video = document.getElementById("camera-video");
// jQueryで書く場合（必ず [0] を付ける！）
// const video = $("#camera-video")[0];
// jQueryの $("#camera-video") で取得したものは「jQuery専用の箱（jQueryオブジェクト）」に入っているため、
// そのままでは .getContext("2d") や .srcObject、.play() といった
// ブラウザ標準（素のJS）の命令がエラーになって使えない
// -----------------------------------------

// 合体映像を映す画用紙-----------------------------------
const canvas = document.getElementById("merge-canvas");
// const canvas = $("#merge-canvas")[0];上と同じ
// --------------------------------------------

// Canvasに絵を描くための「2Dペン」----------------------------------
const ctx = canvas.getContext("2d");
// ブラウザにもともとある標準命令（Web API）
// --------------------------------------------------

// 描画ループをあとで止めるための管理番号
let animationId = null;
// --------------------------------------------------

// 録画機本体を入れる箱--------------------------------
let mediaRecorder = null;
// -------------------------------------------------

// 録画データの破片を溜める空の配列----------------------
let recordedChunks = [];
//---------------------------------------------------- 

// 動画の形式：video/mp4 または video/webm--------------
let mimeType = "";
// --------------------------------------------------

// 保存ファイル名の拡張子：mp4 または webm-----------------
let fileExt = "";
// --------------------------------------------------

// 撮影の進行状況を覚えておく変数 最初は 0 番目の【準備】からスタート----------------------
let currentStep = 0;
// ---------------------------------------------------

// 撮影の進行状況を覚えておく変数 カウントダウン中のボタン連打を防ぐ鍵-----------------------
let isRecording = false;
// ---------------------------------------------------

// 撮影の進行状況を覚えておく変数 setInterval の時計を止めるための管理番号-----------------
let countdownTimer = null;
// ---------------------------------------------------

// WebPを動画撮影時もアニメーションさせるため////////////////////////
let webpFrames = [];     // 分解した全コマ（VideoFrame）を入れる配列
let lastFrameTime = 0;   // 最後にコマを進めた時刻（ms）
let frameIndex = 0;      // 現在表示しているコマの番号
// /////////////////////////////////////////////////////////////////


// *****************************
// 各イベント
// ・ポケモンカード呼び込み
// ・初期表示の切り替え
// ・最初に戻るボタンを押した処理
// ・アングル決定時の表示
// ・ポケモンカードを選んだときの処理
//  （Canvas描画用の Image オブジェクトを裏側で生成）
//      ※ 注仕様変更前の処理コメントアウト済み
//      ※・ポケモンを「呼び出す」ボタンが押されたときの処理
//      ※（Canvas描画用の Image オブジェクトを裏側で生成）
// ・録画ボタン（#start-rec-btn）が押されたときの処理
// ******************************

// ポケモンカード呼び込み--------------------------------------
document.addEventListener("DOMContentLoaded", pokeCardData);
// ----------------------------------------------------------

// 初期表示の切り替え------------------------------------
// 「カメラを起動する」ボタンを押すと
// ポケモン呼び出し画面が消え、撮影・合成画面が出る
$("#to-camera-btn").on("click", function () {
    // カメラを起動する関数
    startCamera();
});
// -------------------------------------------


// 最初に戻るボタンを押した処理---------------------------
// 確認・保存画面が消え、ポケモン呼び出し画面が出る
$("#retry-btn").on("click", function () {

    // パラパラ漫画ループ（drawLoop）を止める
    if (animationId) { cancelAnimationFrame(animationId); animationId = null; }

    // スマホのカメラ電源（ランプ）をオフにする
    if (video.srcObject) {
        video.srcObject.getTracks().forEach(function (track) {
            track.stop();
        });
        video.srcObject = null;
    }

    // プレビュー動画の停止 ＆ メモリ上の仮URLの破棄（お掃除）
    const resultVideo = $("#result-video")[0];
    resultVideo.pause();
    if (resultVideo.src) {
        URL.revokeObjectURL(resultVideo.src);
        resultVideo.src = "";
    }

    // カウントダウンタイマー（念のため）と画面の切り替え
    clearInterval(countdownTimer);

    $("#screen-result").hide();

    $("#screen-select").show();

});
// -----------------------------------------


// アングル決定時の表示----------------------
// <select>（プルダウン）の選択肢が選ばれたときの処理は、change
$("#angle-select").on("change", function () {
    // $(this).val() で選択中の value 属性を取得
    selectedAngle = $(this).val();
    $("#camerawork-desc").text(CAMERAWORK_RECIPES[selectedAngle].description);
});
// -------------------------------------------



// ポケモンカードを選んだときの処理--------------------------------------
// $(A).on("click", B, C) のように引数を3つにする書き方がある
// A が親要素、B が実際にクリック対象にしたい要素（絞り込み用のセレクタ（文字列））、C が実行する関数
$("#poke_container").on("click", ".poke_card", function () {
    // 他のカードの選択を解除
    $('.poke_card').removeClass('is-selected');
    // クリックされたカード（this）を選択状態にする
    $(this).addClass('is-selected');

    // クリックされたカードに埋め込まれている画像URL
    const image = $(this).data("url");

    // Canvas描画用の Image オブジェクトを裏側で生成して、メモリ上に準備
    // 必ず次の順番
    // 1. 新しい画像オブジェクトを作る（ここでは let を書かない！）
    // JavaScriptのメモリ（頭の中）に、新しい画像オブジェクト（画像を入れるための専用の箱）を作成
    // HTMLでいう <img> タグを裏側で1つ生成するのと同じ意味
    // なぜ画面の $("#pokemon-img") をそのまま使わないのか？
    // <canvas> に絵を描く命令（ctx.drawImage(...)）は、
    // JavaScriptが扱える「画像オブジェクト（HTMLImageElement）」を渡すのが一番スムーズで高速なため、
    // 描画専用の画像データを1つ用意
    // なぜここで let を書かないのか？
    // .then(function(response) { ... }) の { } の中で let を付けて変数を宣言すると、
    // その変数はこの { } の中だけの寿命（ローカルスコープ）になり、処理が終わった瞬間に消えてしまうため
    pokemonSpriteImg = new Image();

    // 2. 録画時のセキュリティエラーを防ぐ許可証を付ける（必ず .src より前！）
    // crossOrigin = "Anonymous"で許可証（CORS設定）を付与
    // ブラウザには厳しいセキュリティ機能があり、別のサイトの画像を許可設定なしで使うとエラーの原因になる
    // 画像のダウンロードが始まってから許可証を付けても手遅れになるため、
    // 「ダウンロードを始める前に、まず許可モードをONにする」という順番が必須
    pokemonSpriteImg.crossOrigin = "Anonymous";

    // 3. ポケモンの後ろ姿URLをセットして読み込みを開始する
    // この1行が実行された瞬間に、ブラウザが裏側でインターネット経由の画像ダウンロードを開始
    pokemonSpriteImg.src = image;

    // WebP用に追加/////////////////////////////
    loadAnimatedWebP(image);
    // /////////////////////////////
});
// ----------------------------------------------------------------------------


// 設計変更前の処理 参考用に保存
// ポケモンを「呼び出す」ボタンが押されたときの処理---------------
// 講義のコード参照
// 講義のaxiosは、Promise（プロミス）で書かれている
// 通信やファイルの読み込みなど、「完了するまで少し時間がかかる処理（非同期処理）」を扱うために、
// JavaScriptに標準で用意されている仕組みが Promise 
// Axios「特有」の部分は、axios.get(url) という命令の名前と
// 成功したときの response の中に、response.data という名前でデータが入っていることだけ
// それ以外の .then() .catch() .finally() で数珠つなぎにする部分は、すべてJavaScript共通のルール
// $("#search-btn").on("click", function () {

    // const pokemonId = $("#pokemon-input").val();

    // 図鑑番号を入れずに「呼び出す」ボタンを押されたとき用のエラー防止処理
    // if (!pokemonId) {
        // alert("図鑑番号を入力してください！");
        // return; // ここで処理をストップする
    // }

    // const url = "https://pokeapi.co/api/v2/pokemon/" + pokemonId;

    // axios
        // .get(url)
        // .then(function (response) {
            // console.log(response);
            // const name = response.data.name;
            // const image = response.data.sprites.versions['generation-ix'].champions.back_default

            // $("#pokemon-name").text(name);
            // attr() メソッドは、HTML要素の属性を取得・追加・変更
            // $("#pokemon-img").attr("src", image);

            // Canvas描画用の Image オブジェクトを裏側で生成して、メモリ上に準備
            // 必ず次の順番
            // 1. 新しい画像オブジェクトを作る（ここでは let を書かない！）
            // JavaScriptのメモリ（頭の中）に、新しい画像オブジェクト（画像を入れるための専用の箱）を作成
            // HTMLでいう <img> タグを裏側で1つ生成するのと同じ意味
            // なぜ画面の $("#pokemon-img") をそのまま使わないのか？
            // <canvas> に絵を描く命令（ctx.drawImage(...)）は、
            // JavaScriptが扱える「画像オブジェクト（HTMLImageElement）」を渡すのが一番スムーズで高速なため、
            // 描画専用の画像データを1つ用意
            // なぜここで let を書かないのか？
            // .then(function(response) { ... }) の { } の中で let を付けて変数を宣言すると、
            // その変数はこの { } の中だけの寿命（ローカルスコープ）になり、処理が終わった瞬間に消えてしまうため

            // pokemonSpriteImg = new Image();

            // 2. 録画時のセキュリティエラーを防ぐ許可証を付ける（必ず .src より前！）
            // crossOrigin = "Anonymous"で許可証（CORS設定）を付与
            // ブラウザには厳しいセキュリティ機能があり、別のサイトの画像を許可設定なしで使うとエラーの原因になる
            // 画像のダウンロードが始まってから許可証を付けても手遅れになるため、
            // 「ダウンロードを始める前に、まず許可モードをONにする」という順番が必須

            // pokemonSpriteImg.crossOrigin = "Anonymous";

            // 3. ポケモンの後ろ姿URLをセットして読み込みを開始する
            // この1行が実行された瞬間に、ブラウザが裏側でインターネット経由の画像ダウンロードを開始

            // pokemonSpriteImg.src = image;

            // WebP用に追加/////////////////////////////
            // loadAnimatedWebP(image);
            // /////////////////////////////

        // })
        // .catch(function (error) {
            // console.log(error);
        // })
        // .finally(function () {
            // console.log("done!");
        // });

// });
// -------------------------------------------------------------------------------



// 録画ボタン（#start-rec-btn）が押されたときの処理--------------------------------------------
$("#start-rec-btn").on("click", function () {

    // 連打防止ガード
    if (isRecording) return;

    // カット番号を1つ進め、今回のガイド文と秒数を取り出す
    currentStep++;  // 最初は 0 → 1 になる
    const recipe = CAMERAWORK_RECIPES[selectedAngle];
    const stepText = recipe.steps[currentStep];

    const stepTextNext = recipe.steps[currentStep + 1];

    let timeLeft = recipe.duration[currentStep];

    // 録画の「開始（start）」または「再開（resume）」
    if (currentStep === 1) {
        mediaRecorder.start();
    } else {
        mediaRecorder.resume();
    }

    // 画面を「撮影中（カウントダウン）」の表示にする
    isRecording = true;
    $("#start-rec-btn").prop("disabled", true).text("撮影中...");
    $("#guide-text").text(stepText + "（残り " + timeLeft + " 秒）");

    // 1秒（1000ミリ秒）ごとに動くカウントダウン時計をスタート
    countdownTimer = setInterval(function () {
        timeLeft--; // 残り秒数を1減らす

        // まだ残り秒数がある場合
        if (timeLeft > 0) {
            $("#guide-text").text(stepText + "（残り " + timeLeft + " 秒）");
        } else {
            clearInterval(countdownTimer);  // 時計を止める
            isRecording = false;


            // まだ次のカットが残っている場合
            if (currentStep < 3) {
                mediaRecorder.pause();  // 録画を一時停止
                $("#guide-text").html(`カット ${currentStep} 完了！次は${stepTextNext} <br> 準備ができたらボタンを押してください`);
                $("#start-rec-btn").prop("disabled", false).text((currentStep + 1) + "カット目を撮影開始");
            } else {
                $("#guide-text").text("撮影完了！動画を生成中...");
                mediaRecorder.stop();   // 録画を完全終了 → 自動で onstop が動いて結果画面へ
            }
        }

    }, 1000);

});
// ----------------------------------------------------------------------------------------




// ************************************************************************
// 自作関数各種
// ・カメラを起動する関数：startCamera()
// ・カメラ映像とポケモンの後ろ姿をリアルタイムで合成し続ける関数：drawLoop()
// ・録画機（MediaRecorder）の初期設定と、録画完了後の動画生成処理を予約する関数
// ・アニメーションWebPを全フレーム分解して配列に格納する関数
// ・ポケモンカード呼び込み関数
// ************************************************************************


// カメラを起動する関数------------------------------------
function startCamera() {
    if (!pokemonSpriteImg) {
        alert("ポケモンを選んでください");
        return; // ここで処理をストップする
    }

    if (!selectedAngle) {
        alert("カメラアングルを選択してください");
        return; // ここで処理をストップする
    }


    // 選ばれた画質（"high" / "medium" / "low"）のサイズを取得
    const selectedQuality = $("#quality-select").val();
    const qualitySize = QUALITY_SETTINGS[selectedQuality];


    $("#screen-select").hide();
    $("#screen-camera").show();

    // ブラウザからスマホやPCのカメラ・マイクにアクセスするための標準命令（Web API）
    navigator.mediaDevices.getUserMedia({
        video: {
            facingMode: { ideal: "environment" },
            width: { ideal: qualitySize.width },    // 画角の指定
            height: { ideal: qualitySize.height }   // 画角の指定
        },
        audio: false
    })
        // navigator：今使っているブラウザ自体（ChromeやSafariなど）を表すオブジェクト。
        // .mediaDevices：ブラウザが認識しているカメラやマイクなどの機器一覧を管理する窓口。
        // .getUserMedia(...)：ユーザー（撮影者）に許可を求めて、カメラやマイクの映像・音声データ（ストリーム）を取得する命令。
        // この命令が動くと、スマホやPCの画面に「このサイトがカメラへのアクセスを求めています（許可 / ブロック）」というポップアップが出現
        // getUserMedia のカッコの中には、「どんなカメラ・マイクを使いたいか」という希望条件（制約オブジェクト）を渡す。
        // getUserMedia ブラウザにもともとある標準命令（Web API）
        // video: { facingMode: "environment" }
        // video：カメラ映像を使う、という指定。
        // facingMode: "environment"：スマホやタブレットの「背面カメラ（外側カメラ）」を使う、という指定
        // "environment" ＝ 環境（風景）側 ＝ 外側カメラ
        // "user" ＝ 自分（ユーザー）側 ＝ インカメラ（自撮りカメラ）
        // ※ 補足：{ facingMode: { ideal: "environment" } } のように ideal（できれば外側）を付けると、
        // スマホでは外側カメラを選びつつ、外側カメラがないPCでもエラーにならず内蔵Webカメラを自動で選んでくれるため便利。
        // audio: false マイク（音声）は使わない、という指定
        // もし true にすると「カメラとマイクの両方の許可」が必要になり、撮影者の声や周囲の雑音まで動画に入る
        .then(function (stream) {
            // streamは任意のもので、ブラウザが用意したデータを自分が名付けた箱（引数）で受け取っている
            // カメラから届いた生の映像ストリーム（stream）を、
            // 裏方の <video id="camera-video"> 要素のソース（再生元）として接続
            video.srcObject = stream;

            // <video> が映像の「メタデータ（付随情報：このカメラの縦幅・横幅は何ピクセルか、フレームレートはいくつか等）」を
            // 読み込み終わった瞬間に実行されるイベント予約
            // なぜこれが必要？：video.srcObject = stream; を書いた直後は、まだ映像の到着準備中で videoWidth が 0 のまま
            // サイズ情報が確定するこの合図を待つことで、失敗せずにCanvasのサイズを決められる
            video.onloadedmetadata = function () {

                // 合成用の画用紙（<canvas>）の内部解像度（横幅・縦幅のピクセル数）を、
                // カメラ映像（<video>）の元の縦横サイズとまったく同じ数値に書き換え
                canvas.width = video.videoWidth;
                canvas.height = video.videoHeight;

                // 裏方の <video> の再生をスタート
                // これを実行しないと <video> が最初の1コマ目で一時停止したままになり、
                // あとで <canvas> に描き写しても静止画になる（HTML側に autoplay を書いていても、
                // JavaScript側でも明示的に .play() を呼んでおくとiPhone/Android両方で確実に動く）
                video.play();

                // 自作関数
                drawLoop();

                // 自作関数
                setupRecorder();

                // カメラ起動時の「最初のガイド表示（準備画面）」--------------------------------
                // 「最初は 0 番目の準備テキストを表示して待機する」初期設定

                // やり直しで戻ってきたとき用にリセット
                currentStep = 0;

                isRecording = false;

                const recipe = CAMERAWORK_RECIPES[selectedAngle];

                $("#guide-text").text(recipe.steps[0]);

                $("#start-rec-btn").text("1カット目を撮影開始").prop("disabled", false);
                // -------------------------------------------------------------------------

                console.log(canvas.width, canvas.height);
            };

            // スマホを横向き・縦向きに回転させてカメラの解像度が変わったときにCanvasも合わせる
            video.onresize = function () {
                if (!isRecording && video.videoWidth > 0 && video.videoHeight > 0) {
                    canvas.width = video.videoWidth;
                    canvas.height = video.videoHeight;
                }
            };

        })
        .catch(function (err) {
            console.error("カメラエラー詳細:", err.name, err.message);
            alert("カメラ関係のエラーです: " + err.name);
        })
};
// -----------------------------------------------------------------



// カメラ映像とポケモンの後ろ姿をリアルタイムで合成し続ける関数（1秒間に約60回描画）----------------
function drawLoop() {
    // ctx.drawImage ブラウザにもともとある標準命令（Web API）
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    // （意味：video の今の映像を、左上 (0, 0) からCanvasの幅・高さいっぱいに描き写す）

    ctx.imageSmoothingEnabled = false;
    // ドット絵をボヤけさせずクッキリさせる


    // WebP用に修正///////////////////////////////////////////////////////////////////
    // webpFrames があればアニメーションコマ送り、なければフォールバック（pokeEl）を描画

    // 1. 描画サイズと位置は共通なので先に計算しておく

    const baseSize = Math.min(canvas.width, canvas.height); // 描画サイズと位置の計算（縦でも横でも短い方の辺を基準にする

    const pokeSize = baseSize * 0.8;            // 例: 0.6（画面幅の60%に拡大）
    const x = -pokeSize * 0.25;         // 例: 0.12（左端から12%分はみ出させる）
    const y = canvas.height - pokeSize + (canvas.height * 0.08);    // 例: 0.08（下端から8%分はみ出させる）

    // 2. アニメーションフレームがあるか、従来の静止画かで分岐する
    if (webpFrames.length > 0) {
        // 【アニメーション描画】約35msごとにコマ番号を進める
        const now = performance.now();
        if (now - lastFrameTime >= 25) {    // ← フレームレート
            frameIndex = (frameIndex + 1) % webpFrames.length;
            lastFrameTime = now;
        }
        ctx.drawImage(webpFrames[frameIndex], x, y, pokeSize, pokeSize);

    } else {
        // 【フォールバック描画】ImageDecoder非対応ブラウザ用（従来の処理）

        if (pokemonSpriteImg && pokemonSpriteImg.complete && pokemonSpriteImg.naturalWidth > 0) {
            ctx.drawImage(pokemonSpriteImg, x, y, pokeSize, pokeSize);
        }
    }

    // ////////////////////////////////////////////////////////////////////////////


    // 次のフレーム（約1/60秒後）を予約
    // requestAnimationFrameブラウザにもともとある標準命令（Web API）
    animationId = requestAnimationFrame(drawLoop);
};
// ---------------------------------------------------------------



// 録画機（MediaRecorder）の初期設定と、録画完了後の動画生成処理を予約する関数-------------------------
function setupRecorder() {
    // 1. OS（iPhone / Android）ごとの対応動画形式を自動判別する
    // iPhone(Safari)は mp4 に対応、Android(Chrome)などは非対応なので webm に切り替える
    if (MediaRecorder.isTypeSupported("video/mp4")) {
        // Web API:MediaRecorder 分類：MediaStream Recording API
        // ブラウザ上で映像や音声のストリームを録画（レコーディング）するための機能
        // isTypeSupported() もこのAPIに付属している機能
        mimeType = "video/mp4";
        fileExt = "mp4";
    } else {
        mimeType = "video/webm";
        fileExt = "webm";
    }

    // 2. 合成済みの画用紙（canvas）から、1秒間30コマの動画ストリームを抜き出す
    // （カメラの <video> を直接録るとポケモンが映らないため、必ず canvas から録る）
    const canvasStream = canvas.captureStream(30);
    // Web API:canvas.captureStream(30) 分類：Media Capture from DOM Elements API
    // <canvas> に描かれている絵の動きをリアルタイムでキャプチャし、動画のストリームデータ（MediaStream）に変換する機能

    // 3. 録画データの破片（チャンク）を溜める配列を空にリセットし、録画機を生成する
    recordedChunks = [];
    mediaRecorder = new MediaRecorder(canvasStream, { mimeType: mimeType });

    // 4. 録画中に動画データの破片が届くたび、配列（recordedChunks）に順番に溜め込む予約
    mediaRecorder.ondataavailable = function (e) {
        if (e.data.size > 0) {
            recordedChunks.push(e.data);
        }
    };

    // 5. 全カットが終わり、mediaRecorder.stop() が呼ばれた瞬間に実行される仕上げ処理の予約
    mediaRecorder.onstop = function () {
        // 溜まったデータの破片を1本の動画ファイル（Blob）に合体させる
        const blob = new Blob(recordedChunks, { type: mimeType });
        // Web API:new Blob(...) 分類：File API
        // バラバラに届いた動画データの破片（バイナリデータ）をひとまとめにして、
        // メモリ上に「1つのファイルのような塊（Binary Large Object）」を作る機能

        // メモリ上の動画データにアクセスするための「一時的なURL」を発行する
        const videoUrl = URL.createObjectURL(blob);
        // Web API:URL.createObjectURL(blob) 分類：File API / URL API
        // 役割：メモリ上に作った Blob データに対して、ブラウザ内だけで使える一時的なURL（blob:http://...）を発行

        // 結果画面の再生用 <video> と、保存用リンクに動画URLとファイル名をセットする
        $("#result-video").attr("src", videoUrl);
        $("#download-link").attr("href", videoUrl).attr("download", "pokemon-movie." + fileExt);

        // 撮影画面を隠して、結果プレビュー画面を表示する
        $("#screen-camera").hide();
        $("#screen-result").show();
    };
};
// --------------------------------------------------------------------------------------------



// アニメーションWebPを全フレーム分解して配列に格納する関数////////////////////////////////////////
async function loadAnimatedWebP(url) {
    // 1. 非対応ブラウザ（古いiOS Safariなど）なら何もせず終了（安全装置）
    if (!("ImageDecoder" in window)) {

        return;
    }

    // 2. すでに前のポケモンのフレームが残っていたらメモリ解放して空にする
    webpFrames.forEach(frame => frame.close());
    webpFrames = [];
    frameIndex = 0;

    try {
        // 3. URLから画像データを取得し、デコーダーを初期化
        const response = await fetch(url);
        const buffer = await response.arrayBuffer();
        const decoder = new ImageDecoder({
            data: buffer,
            type: "image/webp"
        });

        // 4. トラック情報の準備完了を待ち、総フレーム数を取得
        await decoder.tracks.ready;
        const frameCount = decoder.tracks.selectedTrack.frameCount;

        // 5. 1コマずつデコードして配列に追加
        for (let i = 0; i < frameCount; i++) {
            const result = await decoder.decode({ frameIndex: i });
            webpFrames.push(result.image);
        }


    } catch (err) {

        console.warn("WebPのデコードに失敗（静止画にフォールバックします）:", err);
    }
}
// /////////////////////////////////////////////////////////////////////////////////



// ポケモンカード呼び込み関数--------------------------------------
async function pokeCardData() {

    const pokeNumberDatas = [658, 448, 778, 6, 197, 700, 445, 887, 282, 94, 136, 25];

    let html = "";

    for (const pokeNumberData of pokeNumberDatas) {

        let url = "https://pokeapi.co/api/v2/pokemon/" + pokeNumberData;

        let url_name = "https://pokeapi.co/api/v2/pokemon-species/" + pokeNumberData;

        try {
            const response = await axios.get(url);
            const response_name = await axios.get(url_name);
            const name = response_name.data.names[9].name;
            const imageFront = response.data.sprites.versions['generation-ix'].champions.front_default;
            const image = response.data.sprites.versions['generation-ix'].champions.back_default;

            html += `
                <div class="poke_card" data-url="${image}">
                <div class="poke_card_img"><img src="${imageFront}" alt=""></div>
                <div class="poke_card_name">${name}</div>
                </div>
                `;

            // console.log(response);
            console.log(response_name);

        } catch (error) {
            console.log(error);
        }
    }
    $("#poke_container").html(html);
};
// -----------------------------------------------------------------------------


