function createModal(modal, title, content) {
  modal.querySelector('#mt').textContent = title;
  content.replaceChildren();
  if (!modal.open) modal.showModal();
  return content;
}

function addModalButton(parent, label, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', onClick);
  parent.append(button);
  return button;
}

window.AppModal = { createModal, addModalButton };
