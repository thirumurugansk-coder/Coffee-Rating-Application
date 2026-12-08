const coffeeList = document.getElementById("coffee-list");
const messageBox = document.getElementById("message");
const totalVotes = document.getElementById("total-votes");
const leaderBox = document.getElementById("leader");

const coffeeEmojis = {
    "Cappuccino": "☕",
    "Latte": "🥛",
    "Espresso": "🫘",
    "Mocha": "🍫",
    "Americano": "🖤",
    "Cold Brew": "🧊"
};

function showMessage(message, isError = false) {
    messageBox.textContent = message;
    messageBox.classList.toggle("error", isError);
}

function renderItems(items) {
    coffeeList.replaceChildren();

    if (!Array.isArray(items) || items.length === 0) {
        const empty = document.createElement("p");
        empty.textContent = "No coffees are available yet.";
        coffeeList.appendChild(empty);
        leaderBox.textContent = "No votes yet";
        totalVotes.textContent = "0";
        return;
    }

    const total = items.reduce((sum, item) => sum + Number(item.votes), 0);
    totalVotes.textContent = total;

    const topVotes = Math.max(...items.map(item => Number(item.votes)));
    const leader = items.find(item => Number(item.votes) === topVotes);
    leaderBox.textContent = topVotes > 0
        ? `${coffeeEmojis[leader.name] || "☕"} ${leader.name} · ${leader.votes} votes`
        : "Waiting for the first vote…";

    items.forEach((item, index) => {
        const card = document.createElement("article");
        card.className = "coffee-card";
        if (index === 0 && topVotes > 0) card.classList.add("is-leader");

        const top = document.createElement("div");
        top.className = "coffee-top";
        const emoji = document.createElement("div");
        emoji.className = "coffee-emoji";
        emoji.textContent = coffeeEmojis[item.name] || "☕";
        const rank = document.createElement("span");
        rank.className = "rank";
        rank.textContent = index === 0 && topVotes > 0 ? "★ LEADING" : `#${index + 1}`;
        top.append(emoji, rank);

        const name = document.createElement("h3");
        name.textContent = item.name;
        const count = document.createElement("p");
        count.className = "vote-count";
        count.textContent = `${item.votes} ${Number(item.votes) === 1 ? "vote" : "votes"}`;

        const button = document.createElement("button");
        button.className = "vote-button";
        button.type = "button";
        button.textContent = "Vote for this coffee";
        button.addEventListener("click", () => castVote(item.id, button));

        card.append(top, name, count, button);
        coffeeList.appendChild(card);
    });
}

async function loadItems() {
    try {
        const response = await fetch("/items");
        if (!response.ok) throw new Error("Could not load coffee items.");
        const items = await response.json();
        renderItems(items);
    } catch (error) {
        showMessage(error.message, true);
        coffeeList.textContent = "Unable to connect to the server. Please refresh.";
    }
}

async function castVote(itemId, button) {
    button.disabled = true;
    showMessage("");
    try {
        const response = await fetch(`/items/${itemId}/vote`, { method: "POST" });
        const result = await response.json();

        if (response.status === 404) {
            showMessage(result.error || "Coffee item not found.", true);
            return;
        }
        if (!response.ok) throw new Error(result.error || "Vote could not be saved.");

        showMessage(`Your vote for ${result.name} has been counted!`);
        await loadItems();
    } catch (error) {
        showMessage(error.message, true);
    } finally {
        button.disabled = false;
    }
}

loadItems();
