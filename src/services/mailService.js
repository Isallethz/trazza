import nodemailer from 'nodemailer';

function isValidEmail(value) {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export async function sendOrderStatusEmail(order, env = process.env, deps = {}) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, APP_BASE_URL } = env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return { sent: false, reason: 'Credenciales SMTP no configuradas' };
  }
  if (!isValidEmail(order.customerContact)) {
    return { sent: false, reason: 'El contacto del cliente no es un correo válido' };
  }

  const baseUrl = (APP_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
  let subject = '';
  let html = '';

  if (order.status === 'PENDIENTE') {
    const trackUrl = `${baseUrl}/?track=${encodeURIComponent(order.trackingCode)}`;
    const itemsHtml = Array.isArray(order.items) && order.items.length > 0
      ? `<ul>${order.items
          .map(
            (i) =>
              `<li>${i.quantity}x ${i.productNameSnapshot} — $${Number(i.subtotal).toFixed(2)}</li>`
          )
          .join('')}</ul>`
      : '';
    const notesHtml =
      order.notes && String(order.notes).trim()
        ? `<p><strong>Nota del cliente:</strong> ${String(order.notes).trim()}</p>`
        : '';

    subject = `Confirmación de tu pedido Trazza ${order.trackingCode}`;
    html = `
      <div style="font-family:sans-serif;color:#2C1E16;">
        <h2>¡Recibimos tu solicitud de pedido!</h2>
        <p>Hola <strong>${order.customerName}</strong>,</p>
        <p>Tu pedido en <strong>Trazza</strong> fue registrado correctamente.</p>
        <p>Tu código de seguimiento único es: <strong style="font-size:18px;color:#8B4513;">${order.trackingCode}</strong></p>
        ${itemsHtml}
        ${notesHtml}
        <p>Total: <strong>$${Number(order.totalAmount).toFixed(2)}</strong></p>
        <p><a href="${trackUrl}" style="display:inline-block;padding:10px 18px;background:#8B4513;color:#fff;text-decoration:none;border-radius:8px;">Ver seguimiento</a></p>
      </div>
    `;
  } else if (order.status === 'LISTO') {
    subject = `Tu pedido Trazza ${order.trackingCode} está LISTO`;
    html = `
      <div style="font-family:sans-serif;color:#2C1E16;">
        <h2>¡Tu pedido está listo para retirar!</h2>
        <p>Hola <strong>${order.customerName}</strong>,</p>
        <p>Tu pedido con código <strong>${order.trackingCode}</strong> ya está <strong>LISTO</strong> para pasar a buscar en Trazza.</p>
        <p>Total: <strong>$${Number(order.totalAmount).toFixed(2)}</strong></p>
      </div>
    `;
  } else if (order.status === 'ENTREGADO') {
    const rateUrl = `${baseUrl}/?rate=${encodeURIComponent(order.ratingToken)}`;
    subject = `¡Gracias por tu compra en Trazza! (${order.trackingCode})`;
    html = `
      <div style="font-family:sans-serif;color:#2C1E16;">
        <h2>¡Gracias por elegir Trazza!</h2>
        <p>Hola <strong>${order.customerName}</strong>,</p>
        <p>Tu pedido <strong>${order.trackingCode}</strong> ha sido marcado como <strong>ENTREGADO</strong>.</p>
        <p>Nos encantaría conocer tu opinión. Puedes calificar tu experiencia aquí:</p>
        <p><a href="${rateUrl}" style="display:inline-block;padding:10px 18px;background:#8B4513;color:#fff;text-decoration:none;border-radius:8px;">Calificar mi pedido</a></p>
      </div>
    `;
  } else {
    return { sent: false, reason: 'Estado sin notificación por correo' };
  }

  try {
    const createTransport = deps.createTransport || nodemailer.createTransport;
    const transporter = createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT || 587),
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });

    await transporter.sendMail({
      from: MAIL_FROM || SMTP_USER,
      to: order.customerContact.trim(),
      subject,
      html,
    });

    return { sent: true };
  } catch (err) {
    return { sent: false, reason: err.message || 'Error al enviar correo SMTP' };
  }
}
