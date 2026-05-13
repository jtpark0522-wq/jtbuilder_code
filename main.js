const drawButton = document.querySelector('.draw-button');
const numbersContainer = document.querySelector('.numbers-container');

const generateLottoSet = () => {
  const numbers = new Set();
  while (numbers.size < 6) {
    const randomNumber = Math.floor(Math.random() * 45) + 1;
    numbers.add(randomNumber);
  }
  return Array.from(numbers).sort((a, b) => a - b);
};

const generateMultipleSets = () => {
  // Clear previous numbers
  numbersContainer.innerHTML = '';

  for (let i = 0; i < 5; i++) {
    const lottoSet = generateLottoSet();
    const setContainer = document.createElement('div');
    setContainer.classList.add('number-set');

    lottoSet.forEach((number, index) => {
      setTimeout(() => {
        const numberBall = document.createElement('div');
        numberBall.classList.add('number-ball');
        const colorClass = `color-${(number % 6) + 1}`;
        numberBall.classList.add(colorClass);
        numberBall.textContent = number;
        setContainer.appendChild(numberBall);
      }, index * 100 + i * 500); // Stagger animation
    });
    numbersContainer.appendChild(setContainer);
  }
};

drawButton.addEventListener('click', generateMultipleSets);

// Optional: Initial draw on page load to show the UI
window.addEventListener('DOMContentLoaded', generateMultipleSets);
