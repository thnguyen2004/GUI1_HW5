// github username: thnguyen2004
// Student email: Thomas_Nguyen3@student.uml.edu

// Stores the official Scrabble letter distribution and values
const TileData = [
    {"letter":"A", "value":1, "amount":9},
	{"letter":"B", "value":3, "amount":2},
	{"letter":"C", "value":3, "amount":2},
	{"letter":"D", "value":2, "amount":4},
	{"letter":"E", "value":1, "amount":12},
	{"letter":"F", "value":4, "amount":2},
	{"letter":"G", "value":2, "amount":3},
	{"letter":"H", "value":4, "amount":2},
	{"letter":"I", "value":1, "amount":9},
	{"letter":"J", "value":8, "amount":1},
	{"letter":"K", "value":5, "amount":1},
	{"letter":"L", "value":1, "amount":4},
	{"letter":"M", "value":3, "amount":2},
	{"letter":"N", "value":1, "amount":5},
	{"letter":"O", "value":1, "amount":8},
	{"letter":"P", "value":3, "amount":2},
	{"letter":"Q", "value":10, "amount":1},
	{"letter":"R", "value":1, "amount":6},
	{"letter":"S", "value":1, "amount":4},
	{"letter":"T", "value":1, "amount":6},
	{"letter":"U", "value":1, "amount":4},
	{"letter":"V", "value":4, "amount":2},
	{"letter":"W", "value":4, "amount":2},
	{"letter":"X", "value":8, "amount":1},
	{"letter":"Y", "value":4, "amount":2},
	{"letter":"Z", "value":10, "amount":1}
];

// Defines the bonus type for each board square by index
const BoardLayout = [
    "normal", "normal", "double-word", "normal", "normal",
    "normal", "double-letter", "normal", "double-letter",
    "normal", "normal", "normal", "double-word", "normal", "normal"
];

// Constants used for board and tile sizing
const BOARD_COUNT = 15;
const TILE_PX = 73;

// Holds all remaining tiles that have not been drawn yet
let TileBag = [];

// Used to give every tile a unique identifier
let TILE_ID_COUNTER = 0;

// Calculated pixel width of each board square
let BOARD_SQUARE_SIZE = 0;

// Tracks which tiles are currently placed on the board
let BoardState = Array(BOARD_COUNT).fill(null);

// Stores the score for the current word and total game score
let CURRENT_SCORE = 0;
let TOTAL_SCORE = 0;

// Allows quick lookup of a letter’s point value
const LetterValueMap = {};
for (let i = 0; i < TileData.length; i++) {
    LetterValueMap[TileData[i].letter] = TileData[i].value;
}

// Initializes the game once the page has fully loaded
$(document).ready(function () {
    // Set up initial game state
    buildTileBag();
    buildBoard();
    dealStartingTiles();
    updateTileCounter();

    // Allow tiles to be dragged back to the rack
    $("#rack-wrapper").droppable({
        accept: ".tile",
        tolerance: "pointer",
        drop: function (event, ui) {
            returnTileToRack(ui.draggable);
        }
    });

    // Handle scoring the current word
    $("#score-btn").click(function () {
        scoreWord();
    });

    // Handle restarting the entire game
    $("#restart-btn").click(function () {
        restartGame();
    });
});

// Builds the tile bag using the letter distribution
function buildTileBag() {
    // Clear any existing tiles
    TileBag = [];

    // Add each letter the correct number of times
    for (let i = 0; i < TileData.length; i++) {
        for (let j = 0; j < TileData[i].amount; j++) {
            TileBag.push(TileData[i].letter);
        }
    }
}

// Draws and removes a random tile from the bag
// Source for random: https://www.w3schools.com/js/js_random.asp
function drawRandomTile() {
    // Stop if no tiles remain
    if (TileBag.length === 0) {
        return null;
    }

    // Choose a random tile index
    const index = Math.floor(Math.random() * TileBag.length);
    return TileBag.splice(index, 1)[0];
}

// Deals the initial 7 tiles to the player’s rack
function dealStartingTiles() {
    // Clear any existing rack tiles
    $("#rack").empty();

    // Draw exactly 7 tiles at the start
    for (let i = 0; i < 7; i++) {
        const letter = drawRandomTile();
        addTileToRack(letter);
    }

    updateTileCounter();
}

// Refills the rack back up to 7 tiles after a word is played
function refillRack() {
    // Calculate how many tiles are missing from the rack
    const currentTiles = $("#rack .tile").length;
    const needed = 7 - currentTiles;

    // Draw only the number of tiles needed
    for (let i = 0; i < needed; i++) {
        if (TileBag.length === 0) {
            break;
        }

        const letter = drawRandomTile();
        addTileToRack(letter);
    }

    updateTileCounter();
}

// Creates a draggable tile element and adds it to the rack
// Source for dragging: https://api.jqueryui.com/draggable/
function addTileToRack(letter) {
    // Ignore invalid draws
    if (!letter) {
        return;
    }

    const tile = $("<img>");
    tile.addClass("tile");
    tile.attr("src", "images/tiles/Scrabble_Tile_" + letter + ".jpg");
    tile.attr("data-letter", letter);
    tile.attr("data-tile-id", TILE_ID_COUNTER++);

    // Make the tile draggable using jQuery UI
    tile.draggable({
        containment: "#parent",
        stack: ".tile",
        revert: "invalid",
        start: function (event, ui) {
            ui.helper.css({ transform: "none" });
        }
    });

    $("#rack").append(tile);
}

// Builds the one-row Scrabble board and its drop targets
// Source for droppable: https://api.jqueryui.com/droppable/
function buildBoard() {
    // Clear the board container
    $("#board").empty();

    // Calculate square width based on board size
    BOARD_SQUARE_SIZE = $("#board-wrapper").width() / BOARD_COUNT;

    for (let i = 0; i < BOARD_COUNT; i++) {
        const square = $("<div>");
        square.addClass("board-square");
        square.attr("data-index", i);

        square.css({
            left: i * BOARD_SQUARE_SIZE + "px",
            top: "3px",
            width: BOARD_SQUARE_SIZE + "px",
            height: BOARD_SQUARE_SIZE + "px"
        });

        // Allow tiles to be dropped onto this square
        square.droppable({
            accept: ".tile",
            tolerance: "pointer",
            hoverClass: "board-hover",
            drop: handleTileDrop
        });

        $("#board").append(square);
    }
}

// Handles placing a tile onto a board square
function handleTileDrop(event, ui) {
    const tile = ui.draggable;
    const index = parseInt($(this).attr("data-index"), 10);

    // Count how many tiles are already on the board
    let tilesOnBoard = 0;
    for (let i = 0; i < BoardState.length; i++) {
        if (BoardState[i] !== null) {
            tilesOnBoard++;
        }
    }

    // Prevent stacking tiles on the same square
    if (BoardState[index] !== null) {
        returnTileToRack(tile);
        return;
    }

    // Enforce adjacency rule after the first tile
    if (tilesOnBoard > 0 && !hasAdjacentTile(index)) {
        returnTileToRack(tile);
        return;
    }

    // Remove tile from any previous board position
    removeTileFromBoard(tile.attr("data-tile-id"));

    // Save tile information into board state
    BoardState[index] = {
        tileId: tile.attr("data-tile-id"),
        letter: tile.attr("data-letter"),
        value: LetterValueMap[tile.attr("data-letter")],
        bonus: BoardLayout[index]
    };

    tile.attr("data-square", index);
    $("#board").append(tile);

    // Position the tile visually on the board square
    tile.css({
        position: "absolute",
        width: TILE_PX + "px",
        height: TILE_PX + "px",
        left: index * BOARD_SQUARE_SIZE + (BOARD_SQUARE_SIZE - TILE_PX) / 2 + "px",
        top: (BOARD_SQUARE_SIZE - TILE_PX) / 2 + 3 + "px"
    });

    updateCurrentScore();
}

// Moves a tile from the board back to the rack
function returnTileToRack(tile) {
    // Remove the tile from board tracking
    removeTileFromBoard(tile.attr("data-tile-id"));

    tile.removeAttr("data-square");
    tile.css({
        position: "relative",
        left: "",
        top: ""
    });

    $("#rack").append(tile);
    updateCurrentScore();
}

// Removes a tile from BoardState using its unique id
function removeTileFromBoard(tileId) {
    for (let i = 0; i < BoardState.length; i++) {
        if (BoardState[i] && BoardState[i].tileId == tileId) {
            BoardState[i] = null;
            break;
        }
    }
}

// Checks if a board position is next to an existing tile
function hasAdjacentTile(index) {
    if (index > 0 && BoardState[index - 1] !== null) {
        return true;
    }
    if (index < BOARD_COUNT - 1 && BoardState[index + 1] !== null) {
        return true;
    }
    return false;
}

// Recalculates the current word score based on board contents
// Source for sorting to detect gaps: https://www.w3schools.com/js/js_array_sort.asp
function updateCurrentScore() {
    const occupied = [];

    // Collect all occupied board positions
    for (let i = 0; i < BoardState.length; i++) {
        if (BoardState[i] !== null) {
            occupied.push(i);
        }
    }

    // A valid word must contain at least two tiles
    if (occupied.length < 2) {
        invalidateScore();
        return;
    }

    // Sort positions to detect gaps
    occupied.sort(function (a, b) {
        return a - b;
    });

    // Invalidate score if there is a gap
    for (let i = 1; i < occupied.length; i++) {
        if (occupied[i] !== occupied[i - 1] + 1) {
            invalidateScore();
            return;
        }
    }

    let score = 0;
    let wordMultiplier = 1;

    // Apply letter and word bonuses
    for (let i = 0; i < occupied.length; i++) {
        const tile = BoardState[occupied[i]];
        let letterScore = tile.value;

        if (tile.bonus === "double-letter") {
            letterScore = letterScore * 2;
        }

        if (tile.bonus === "double-word") {
            wordMultiplier = wordMultiplier * 2;
        }

        score += letterScore;
    }

    CURRENT_SCORE = score * wordMultiplier;
    $("#current-score").text(CURRENT_SCORE);
    $("#score-btn").prop("disabled", false);
}

// Clears the current word score and disables scoring
function invalidateScore() {
    CURRENT_SCORE = 0;
    $("#current-score").text(0);
    $("#score-btn").prop("disabled", true);
}

// Scores the current word and advances to the next round
function scoreWord() {
    if (CURRENT_SCORE === 0) {
        return;
    }

    TOTAL_SCORE += CURRENT_SCORE;
    $("#total-score").text(TOTAL_SCORE);

    clearBoardAndConsumeTiles();
    refillRack();

    invalidateScore();
    updateTileCounter();

    if (tilesRemaining() === 0) {
        alert("No more tiles left. Game over!");
    }
}

// Removes tiles from the board and consumes them from the distribution
function clearBoardAndConsumeTiles() {
    for (let i = 0; i < BoardState.length; i++) {
        if (BoardState[i] !== null) {
            decrementTileData(BoardState[i].letter);
            $(".tile[data-tile-id='" + BoardState[i].tileId + "']").remove();
        }
    }

    BoardState = Array(BOARD_COUNT).fill(null);
}

// Returns the total number of tiles remaining in the game
function tilesRemaining() {
    return TileBag.length + $("#rack .tile").length;
}

// Updates the tile counter displayed to the user
function updateTileCounter() {
    $("#tiles-remaining").text(tilesRemaining());
}

// Decreases the remaining count for a specific letter
function decrementTileData(letter) {
    for (let i = 0; i < TileData.length; i++) {
        if (TileData[i].letter === letter && TileData[i].amount > 0) {
            TileData[i].amount--;
            break;
        }
    }
}

// Resets all game state and starts a fresh game
function restartGame() {
    CURRENT_SCORE = 0;
    TOTAL_SCORE = 0;

    $("#current-score").text(0);
    $("#total-score").text(0);
    $("#score-btn").prop("disabled", true);

    const original = {
        A:9,B:2,C:2,D:4,E:12,F:2,G:3,H:2,I:9,
        J:1,K:1,L:4,M:2,N:5,O:8,P:2,Q:1,R:6,
        S:4,T:6,U:4,V:2,W:2,X:1,Y:2,Z:1
    };

    for (let i = 0; i < TileData.length; i++) {
        TileData[i].amount = original[TileData[i].letter];
    }

    for (let i = 0; i < BoardState.length; i++) {
        if (BoardState[i] !== null) {
            $(".tile[data-tile-id='" + BoardState[i].tileId + "']").remove();
        }
    }

    BoardState = Array(BOARD_COUNT).fill(null);
    $("#rack").empty();

    buildTileBag();
    dealStartingTiles();
    updateTileCounter();
}