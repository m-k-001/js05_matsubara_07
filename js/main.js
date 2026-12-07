// **********************************
// 変数設定とオブジェクト
// ・カメラ映像と合成するためのポケモン画像の変数
// ・アングル設定変数
// ・アングル設定オブジェクト
// ・カメラ映像の受け皿変数
// ・合体映像を映す変数
// ・Canvasに絵を描くための変数
// ・描画ループをあとで止めるための管理番号変数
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
            "【準備】ポケモンを画面下に配置してください",
            "【1/2】ゆっくり前に歩き始めます...",
            "【2/2】対象物に近づいてストップ！"
        ]
    },
    tilt_up: {
        title: "観察",
        description: "ポケモンと色々なものを観察しましょう",
        steps: [
            "【準備】ポケモンを画面下に配置してください",
            "【1/2】対象物の全体を撮影",
            "【2/2】対象物の特徴的な部分をアップ"
        ]
    }
};
// --------------------------------------------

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



// *****************************
// 各イベント
// ・初期表示の切り替え
// ・アングル決定時の表示
// ・ポケモンを「呼び出す」ボタンが押されたときの処理
//    （Canvas描画用の Image オブジェクトを裏側で生成）
// ******************************

// 初期表示の切り替え-------------------
// 「カメラを起動する」ボタンを押すと
// ポケモン呼び出し画面が消え、撮影・合成画面が出る
$("#to-camera-btn").on("click", function () {
    // カメラを起動する関数
    startCamera();
});

// 最初に戻るボタンを押すと
// 確認・保存画面が消え、ポケモン呼び出し画面が出る
$("#retry-btn").on("click", function () {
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


// ポケモンを「呼び出す」ボタンが押されたときの処理---------------
// 講義のコード参照
// 講義のaxiosは、Promise（プロミス）で書かれている
// 通信やファイルの読み込みなど、「完了するまで少し時間がかかる処理（非同期処理）」を扱うために、
// JavaScriptに標準で用意されている仕組みが Promise 
// Axios「特有」の部分は、axios.get(url) という命令の名前と
// 成功したときの response の中に、response.data という名前でデータが入っていることだけ
// それ以外の .then() .catch() .finally() で数珠つなぎにする部分は、すべてJavaScript共通のルール
$("#search-btn").on("click", function () {

    const pokemonId = $("#pokemon-input").val();

    // 図鑑番号を入れずに「呼び出す」ボタンを押されたとき用のエラー防止処理
    if (!pokemonId) {
        alert("図鑑番号を入力してください！");
        return; // ここで処理をストップする
    }

    const url = "https://pokeapi.co/api/v2/pokemon/" + pokemonId;

    axios
        .get(url)
        .then(function (response) {
            console.log(response);
            const name = response.data.name;
            const image = response.data.sprites.back_default;
            $("#pokemon-name").text(name);
            // attr() メソッドは、HTML要素の属性を取得・追加・変更
            $("#pokemon-img").attr("src", image);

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

        })
        .catch(function (error) {
            console.log(error);
        })
        .finally(function () {
            console.log("done!");
        });

});
// -------------------------------------------


// ************************************************************************
// 関数各種
// ・カメラを起動する関数：startCamera()
// ・カメラ映像とポケモンの後ろ姿をリアルタイムで合成し続ける関数：drawLoop()
// ************************************************************************

// カメラを起動する関数--------------------
function startCamera() {
    if (!pokemonSpriteImg) {
        alert("図鑑番号を入力してください");
        return; // ここで処理をストップする
    }

    if (!selectedAngle) {
        alert("カメラアングルを選択してください");
        return; // ここで処理をストップする
    }

    $("#screen-select").hide();
    $("#screen-camera").show();

    // ブラウザからスマホやPCのカメラ・マイクにアクセスするための標準命令（Web API）
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false })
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

                drawLoop();

                console.log(canvas.width, canvas.height);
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

    if (pokemonSpriteImg && pokemonSpriteImg.complete) {

        // ポケモンの大きさ（pokeSize）：canvas.width * 0.4（画面幅の40%の大きさにする）
        const pokeSize = canvas.width * 0.4;
        // 横位置（x）：(canvas.width - pokeSize) / 2（左右の真ん中に置く）
        const x = (canvas.width - pokeSize) / 2;
        // 縦位置（y）：canvas.height - pokeSize - (canvas.height * 0.05)（一番下から少しだけ浮かせる）
        const y = canvas.height - pokeSize - (canvas.height * 0.05);

        // ctx.drawImageブラウザにもともとある標準命令（Web API）
        ctx.drawImage(pokemonSpriteImg, x, y, pokeSize, pokeSize);
        // ctx.drawImage( 画像 , 横位置x , 縦位置y , 横幅 , 縦幅 )
    }
    // 次のフレーム（約1/60秒後）を予約
    // requestAnimationFrameブラウザにもともとある標準命令（Web API）
    animationId = requestAnimationFrame(drawLoop);
};
// ---------------------------------------------------------------
