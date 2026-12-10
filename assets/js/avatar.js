document.querySelectorAll('.author__avatar-button').forEach(function (button) {
  const avatar = button.querySelector('img');
  let angle = 0;

  button.addEventListener('click', function () {
    angle += 90;
    avatar.style.transform = 'rotate(' + angle + 'deg)';
  });
});
