import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { mostrar, sitio } from '../../content/sitio';
import { enlaceWhatsApp } from '../../lib/whatsapp';

/** Formulario que arma el mensaje y abre WhatsApp. No guarda datos en ningún servidor. */
export default function Contacto() {
  const [error, setError] = useState('');

  const enviar = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!f.get('autorizo')) {
      setError('Para continuar, autorice el tratamiento de sus datos.');
      return;
    }
    setError('');
    const url = enlaceWhatsApp({
      nombre: String(f.get('nombre') ?? '').trim(),
      servicio: String(f.get('servicio') ?? ''),
      municipio: String(f.get('municipio') ?? ''),
      mensaje: String(f.get('mensaje') ?? '').trim(),
    });
    window.open(url, '_blank', 'noopener');
  };

  return (
    <section className="bloque contacto" id="contacto" aria-labelledby="contacto-titulo">
      <div className="contacto-txt">
        <p className="eti" data-aparecer>Contacto</p>
        <h2 id="contacto-titulo" data-aparecer>Cuéntenos su proyecto</h2>
        <p className="texto-suave" data-aparecer>
          Llene el formulario y se abrirá WhatsApp con su mensaje listo para enviar.
        </p>
        <dl className="datos" data-aparecer>
          <div><dt>WhatsApp</dt><dd>{mostrar(sitio.contacto.whatsapp)}</dd></div>
          <div><dt>Correo</dt><dd>{mostrar(sitio.contacto.correo)}</dd></div>
          <div><dt>Horario</dt><dd>{mostrar(sitio.contacto.horario)}</dd></div>
        </dl>
      </div>
      <form className="formulario panel-vidrio" onSubmit={enviar} noValidate={false} data-aparecer>
        <div className="campo">
          <label htmlFor="f-nombre">Nombre</label>
          <input id="f-nombre" name="nombre" autoComplete="name" required />
        </div>
        <div className="campo-doble">
          <div className="campo">
            <label htmlFor="f-servicio">Servicio</label>
            <select id="f-servicio" name="servicio" required defaultValue="">
              <option value="" disabled>Elija una opción</option>
              {sitio.servicios.map((s) => <option key={s.id}>{s.titulo}</option>)}
              <option>Otro</option>
            </select>
          </div>
          <div className="campo">
            <label htmlFor="f-municipio">Municipio</label>
            <select id="f-municipio" name="municipio" required defaultValue="">
              <option value="" disabled>Elija una opción</option>
              {sitio.municipios.map((m) => <option key={m.nombre}>{m.nombre}</option>)}
              <option>Otro</option>
            </select>
          </div>
        </div>
        <div className="campo">
          <label htmlFor="f-mensaje">¿Qué necesita? <span className="opcional">(opcional)</span></label>
          <textarea id="f-mensaje" name="mensaje" rows={4} placeholder="Medidas aproximadas, tipo de vidrio, fecha deseada…" />
        </div>
        <p className="aviso">
          Kairos Glass usará estos datos solo para responder su solicitud por WhatsApp, según la{' '}
          <Link to="/politica-de-datos">política de tratamiento de datos</Link>. Este formulario no guarda información.
        </p>
        <div className="casilla">
          <input id="f-autorizo" name="autorizo" type="checkbox" required aria-describedby={error ? 'f-error' : undefined} />
          <label htmlFor="f-autorizo">Autorizo el tratamiento de mis datos personales (Ley 1581 de 2012).</label>
        </div>
        {error && <p id="f-error" className="error" role="alert">{error}</p>}
        <button className="btn btn-p" type="submit">Abrir WhatsApp con mi mensaje</button>
      </form>
    </section>
  );
}
