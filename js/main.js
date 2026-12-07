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
    $("#screen-select").hide();
    $("#screen-camera").show();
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


// *****************************
// 関数各種
// ・カメラを起動する関数：startCamera()
// ******************************

// カメラを起動する関数--------------------
function startCamera(){
    if(!pokemonSpriteImg){
        alert("図鑑番号を入力してください");
        return; // ここで処理をストップする
    }

    if(!selectedAngle){
        alert("カメラアングルを選択してください");
        return; // ここで処理をストップする
    }
};
