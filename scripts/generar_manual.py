"""
Genera el Manual de Usuario del Sistema de Control Prenatal en PDF.
Uso: python scripts/generar_manual.py
"""
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import cm
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle,
    HRFlowable, KeepTogether, PageBreak
)
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_JUSTIFY
import os

OUTPUT = os.path.join(os.path.dirname(__file__), '..', 'docs', 'Manual_de_Usuario.pdf')
os.makedirs(os.path.dirname(OUTPUT), exist_ok=True)

# ── Colores ──────────────────────────────────────────────────────────────────
AZUL        = colors.HexColor('#1d4ed8')
AZUL_CLARO  = colors.HexColor('#dbeafe')
TEAL        = colors.HexColor('#0d9488')
GRIS_CLARO  = colors.HexColor('#f8fafc')
GRIS_BORDE  = colors.HexColor('#e2e8f0')
GRIS_TEXTO  = colors.HexColor('#475569')
VERDE       = colors.HexColor('#16a34a')
VERDE_CLARO = colors.HexColor('#dcfce7')
NARANJA     = colors.HexColor('#ea580c')
NARANJA_CL  = colors.HexColor('#fff7ed')
ROJO        = colors.HexColor('#dc2626')
BLANCO      = colors.white

# ── Estilos ───────────────────────────────────────────────────────────────────
styles = getSampleStyleSheet()

def S(name, **kw):
    return ParagraphStyle(name, **kw)

estilo_titulo_portada = S('TituloPortada', fontSize=28, textColor=BLANCO,
    alignment=TA_CENTER, fontName='Helvetica-Bold', leading=34)
estilo_subtitulo_portada = S('SubtituloPortada', fontSize=14, textColor=AZUL_CLARO,
    alignment=TA_CENTER, fontName='Helvetica', leading=20)
estilo_version_portada = S('VersionPortada', fontSize=10, textColor=AZUL_CLARO,
    alignment=TA_CENTER, fontName='Helvetica')

estilo_h1 = S('H1', fontSize=18, textColor=AZUL, fontName='Helvetica-Bold',
    spaceAfter=6, spaceBefore=18, leading=22)
estilo_h2 = S('H2', fontSize=13, textColor=AZUL, fontName='Helvetica-Bold',
    spaceAfter=4, spaceBefore=12, leading=17)
estilo_h3 = S('H3', fontSize=11, textColor=GRIS_TEXTO, fontName='Helvetica-Bold',
    spaceAfter=3, spaceBefore=8, leading=14)
estilo_cuerpo = S('Cuerpo', fontSize=10, textColor=colors.HexColor('#1e293b'),
    fontName='Helvetica', leading=15, spaceAfter=4, alignment=TA_JUSTIFY)
estilo_paso = S('Paso', fontSize=10, textColor=colors.HexColor('#1e293b'),
    fontName='Helvetica', leading=16, spaceAfter=3, leftIndent=12)
estilo_nota = S('Nota', fontSize=9, textColor=GRIS_TEXTO,
    fontName='Helvetica-Oblique', leading=13, spaceAfter=3)
estilo_label_img = S('LabelImg', fontSize=9, textColor=GRIS_TEXTO,
    fontName='Helvetica-Oblique', alignment=TA_CENTER, leading=12)
estilo_toc = S('TOC', fontSize=10, textColor=colors.HexColor('#1e293b'),
    fontName='Helvetica', leading=18, leftIndent=8)
estilo_toc_sec = S('TOCSec', fontSize=9, textColor=GRIS_TEXTO,
    fontName='Helvetica', leading=15, leftIndent=24)

# ── Helpers ───────────────────────────────────────────────────────────────────
def hr(color=GRIS_BORDE, width=1):
    return HRFlowable(width='100%', thickness=width, color=color, spaceAfter=6, spaceBefore=6)

def placeholder_imagen(etiqueta, alto=5.5):
    """Caja gris con etiqueta para que el usuario pegue su captura."""
    data = [[Paragraph(f'[ Captura de pantalla: {etiqueta} ]', estilo_label_img)]]
    t = Table(data, colWidths=[15*cm], rowHeights=[alto*cm])
    t.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), GRIS_CLARO),
        ('BOX',        (0,0), (-1,-1), 1, GRIS_BORDE),
        ('VALIGN',     (0,0), (-1,-1), 'MIDDLE'),
        ('ALIGN',      (0,0), (-1,-1), 'CENTER'),
        ('TOPPADDING', (0,0), (-1,-1), 18),
        ('BOTTOMPADDING', (0,0), (-1,-1), 18),
    ]))
    return t

def nota_box(texto, tipo='info'):
    colores_tipo = {
        'info':    (AZUL_CLARO,  AZUL,    'ℹ'),
        'tip':     (VERDE_CLARO, VERDE,   '✔'),
        'warning': (NARANJA_CL,  NARANJA, '⚠'),
        'error':   (colors.HexColor('#fee2e2'), ROJO, '✖'),
    }
    bg, fg, icono = colores_tipo.get(tipo, colores_tipo['info'])
    st = ParagraphStyle('NB', fontSize=9, textColor=fg, fontName='Helvetica-Bold',
        leading=13, leftIndent=6)
    data = [[Paragraph(f'{icono}  {texto}', st)]]
    t = Table(data, colWidths=[15*cm])
    t.setStyle(TableStyle([
        ('BACKGROUND',    (0,0), (-1,-1), bg),
        ('BOX',           (0,0), (-1,-1), 1, fg),
        ('TOPPADDING',    (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING',   (0,0), (-1,-1), 10),
    ]))
    return t

def paso(n, texto):
    return Paragraph(f'<b>{n}.</b>  {texto}', estilo_paso)

def seccion_header(numero, titulo):
    return [
        Spacer(1, 0.3*cm),
        hr(AZUL, 2),
        Paragraph(f'{numero}. {titulo}', estilo_h1),
        hr(GRIS_BORDE),
        Spacer(1, 0.2*cm),
    ]

# ── Numeración de páginas ──────────────────────────────────────────────────────
def pie_pagina(canvas, doc):
    canvas.saveState()
    canvas.setFont('Helvetica', 8)
    canvas.setFillColor(GRIS_TEXTO)
    canvas.drawCentredString(A4[0]/2, 1.5*cm,
        f'Manual de Usuario — Sistema de Control Prenatal   |   Página {doc.page}')
    canvas.setStrokeColor(GRIS_BORDE)
    canvas.setLineWidth(0.5)
    canvas.line(2*cm, 1.8*cm, A4[0]-2*cm, 1.8*cm)
    canvas.restoreState()

def cabecera(canvas, doc):
    if doc.page == 1:
        return
    canvas.saveState()
    canvas.setFont('Helvetica', 8)
    canvas.setFillColor(GRIS_TEXTO)
    canvas.drawString(2*cm, A4[1]-1.2*cm, 'Sistema de Control Prenatal')
    canvas.drawRightString(A4[0]-2*cm, A4[1]-1.2*cm, 'Manual de Usuario')
    canvas.setStrokeColor(GRIS_BORDE)
    canvas.line(2*cm, A4[1]-1.5*cm, A4[0]-2*cm, A4[1]-1.5*cm)
    canvas.restoreState()

def on_page(canvas, doc):
    cabecera(canvas, doc)
    pie_pagina(canvas, doc)

# ── PORTADA ────────────────────────────────────────────────────────────────────
def portada():
    def _portada(canvas, doc):
        w, h = A4
        # Fondo azul
        canvas.setFillColor(AZUL)
        canvas.rect(0, h*0.45, w, h*0.55, fill=1, stroke=0)
        # Franja teal
        canvas.setFillColor(TEAL)
        canvas.rect(0, h*0.42, w, h*0.04, fill=1, stroke=0)
        # Fondo blanco inferior
        canvas.setFillColor(BLANCO)
        canvas.rect(0, 0, w, h*0.42, fill=1, stroke=0)
        # Logo / icono (círculo con texto)
        canvas.setFillColor(BLANCO)
        canvas.circle(w/2, h*0.72, 2.8*cm, fill=1, stroke=0)
        canvas.setFont('Helvetica-Bold', 32)
        canvas.setFillColor(AZUL)
        canvas.drawCentredString(w/2, h*0.72 - 10, '🤰')
        # Títulos
        canvas.setFont('Helvetica-Bold', 26)
        canvas.setFillColor(BLANCO)
        canvas.drawCentredString(w/2, h*0.60, 'SISTEMA DE CONTROL')
        canvas.setFont('Helvetica-Bold', 26)
        canvas.drawCentredString(w/2, h*0.55, 'PRENATAL')
        canvas.setFont('Helvetica', 13)
        canvas.setFillColor(AZUL_CLARO)
        canvas.drawCentredString(w/2, h*0.50, 'Manual de Usuario')
        # Datos inferiores
        canvas.setFont('Helvetica-Bold', 12)
        canvas.setFillColor(AZUL)
        canvas.drawCentredString(w/2, h*0.34, 'Versión 1.0  —  2026')
        canvas.setFont('Helvetica', 10)
        canvas.setFillColor(GRIS_TEXTO)
        canvas.drawCentredString(w/2, h*0.28, 'Centro de Salud  |  Área de Obstetricia')
        canvas.drawCentredString(w/2, h*0.24, 'Confidencial — Solo para personal autorizado')
        # Línea decorativa
        canvas.setStrokeColor(TEAL)
        canvas.setLineWidth(3)
        canvas.line(w*0.3, h*0.20, w*0.7, h*0.20)
    return _portada

# ── CONTENIDO ─────────────────────────────────────────────────────────────────
story = []

# ── Tabla de contenidos ───────────────────────────────────────────────────────
story.append(PageBreak())   # la portada ocupa la primera página, se dibuja aparte
story.append(Paragraph('Tabla de Contenidos', estilo_h1))
story.append(hr(AZUL, 2))
story.append(Spacer(1, 0.3*cm))

toc_items = [
    ('1', 'Introducción',                        []),
    ('2', 'Requisitos del sistema',              []),
    ('3', 'Acceso al sistema (Login)',           ['3.1 Inicio de sesión', '3.2 Recuperar contraseña']),
    ('4', 'Panel Principal (Dashboard)',         ['4.1 Navegación lateral', '4.2 Resumen de estadísticas']),
    ('5', 'Gestión de Gestantes',                ['5.1 Listar y filtrar', '5.2 Agregar gestante', '5.3 Ver detalle', '5.4 FPP y semanas de gestación']),
    ('6', 'Suplementos por Trimestre',           ['6.1 Seleccionar gestante', '6.2 Registrar cumplimiento', '6.3 Semanas y extras']),
    ('7', 'Historial Clínico',                   ['7.1 Seleccionar paciente', '7.2 Tabs de consulta', '7.3 Editar observación']),
    ('8', 'Pacientes',                           ['8.1 Buscar y filtrar', '8.2 Nuevo paciente', '8.3 Ver historial']),
    ('9', 'Programación de Controles',           ['9.1 Agendar control', '9.2 Registrar observación']),
    ('10', 'Reportes',                           []),
    ('11', 'Mensajes',                           []),
    ('12', 'Configuración de Perfil',            []),
    ('13', 'Administración (Admin)',             ['13.1 Gestión de usuarios', '13.2 Gestión de roles']),
    ('14', 'Cierre de sesión',                   []),
    ('15', 'Preguntas frecuentes (FAQ)',         []),
]
for num, titulo, subs in toc_items:
    story.append(Paragraph(f'<b>{num}.</b>  {titulo}', estilo_toc))
    for s in subs:
        story.append(Paragraph(s, estilo_toc_sec))

story.append(PageBreak())

# ── 1. Introducción ────────────────────────────────────────────────────────────
story += seccion_header('1', 'Introducción')
story.append(Paragraph(
    'El <b>Sistema de Control Prenatal</b> es una plataforma web diseñada para el personal de salud '
    '(médicos, obstetras y administrativos) que permite gestionar de manera integral el seguimiento '
    'de pacientes gestantes: registro de datos, cálculo de FPP, control de suplementos, historial '
    'clínico, programación de controles y generación de reportes.',
    estilo_cuerpo))
story.append(Spacer(1, 0.3*cm))
story.append(nota_box('Este manual está dirigido al personal autorizado del centro de salud. '
    'Cada sección cubre un módulo específico del sistema.', 'info'))

# ── 2. Requisitos ──────────────────────────────────────────────────────────────
story.append(PageBreak())
story += seccion_header('2', 'Requisitos del sistema')
data = [
    ['Requisito', 'Detalle'],
    ['Navegador', 'Google Chrome 110+, Firefox 110+, Edge 110+'],
    ['Conexión', 'Internet estable (mínimo 2 Mbps)'],
    ['Resolución', '1280 × 720 px o superior'],
    ['Credenciales', 'Usuario y contraseña proporcionados por el administrador'],
]
t = Table(data, colWidths=[5*cm, 10*cm])
t.setStyle(TableStyle([
    ('BACKGROUND',    (0,0), (-1,0), AZUL),
    ('TEXTCOLOR',     (0,0), (-1,0), BLANCO),
    ('FONTNAME',      (0,0), (-1,0), 'Helvetica-Bold'),
    ('FONTSIZE',      (0,0), (-1,-1), 9),
    ('ROWBACKGROUNDS',(0,1), (-1,-1), [GRIS_CLARO, BLANCO]),
    ('GRID',          (0,0), (-1,-1), 0.5, GRIS_BORDE),
    ('TOPPADDING',    (0,0), (-1,-1), 6),
    ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ('LEFTPADDING',   (0,0), (-1,-1), 8),
    ('VALIGN',        (0,0), (-1,-1), 'MIDDLE'),
]))
story.append(t)

# ── 3. Login ───────────────────────────────────────────────────────────────────
story.append(PageBreak())
story += seccion_header('3', 'Acceso al sistema (Login)')
story.append(Paragraph('3.1  Inicio de sesión', estilo_h2))
story.append(Paragraph('Para acceder al sistema siga los siguientes pasos:', estilo_cuerpo))
story.append(paso(1, 'Abra su navegador e ingrese la dirección del sistema proporcionada por el administrador.'))
story.append(paso(2, 'En la pantalla de inicio de sesión, escriba su <b>correo electrónico</b> en el primer campo.'))
story.append(paso(3, 'Escriba su <b>contraseña</b> en el segundo campo.'))
story.append(paso(4, 'Haga clic en el botón <b>"Iniciar Sesión"</b>.'))
story.append(paso(5, 'Si las credenciales son correctas, será redirigido al Panel Principal.'))
story.append(Spacer(1, 0.3*cm))
story.append(placeholder_imagen('Pantalla de Login — formulario de correo y contraseña'))
story.append(Spacer(1, 0.2*cm))
story.append(nota_box('Si olvida su contraseña, contacte al administrador del sistema para que la restablezca desde Admin → Usuarios.', 'warning'))

story.append(Spacer(1, 0.4*cm))
story.append(Paragraph('3.2  Roles de usuario', estilo_h2))
story.append(Paragraph('El sistema maneja dos roles principales:', estilo_cuerpo))
data2 = [
    ['Rol', 'Acceso'],
    ['Doctor / Personal de Salud', 'Dashboard, Gestantes, Pacientes, Historial, Programación, Reportes, Mensajes, Configuración'],
    ['Administrador', 'Todo lo anterior + Admin (Usuarios y Roles)'],
]
t2 = Table(data2, colWidths=[5*cm, 10*cm])
t2.setStyle(TableStyle([
    ('BACKGROUND',    (0,0), (-1,0), TEAL),
    ('TEXTCOLOR',     (0,0), (-1,0), BLANCO),
    ('FONTNAME',      (0,0), (-1,0), 'Helvetica-Bold'),
    ('FONTSIZE',      (0,0), (-1,-1), 9),
    ('ROWBACKGROUNDS',(0,1), (-1,-1), [VERDE_CLARO, BLANCO]),
    ('GRID',          (0,0), (-1,-1), 0.5, GRIS_BORDE),
    ('TOPPADDING',    (0,0), (-1,-1), 6),
    ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ('LEFTPADDING',   (0,0), (-1,-1), 8),
    ('VALIGN',        (0,0), (-1,-1), 'TOP'),
    ('FONTNAME',      (0,1), (0,-1), 'Helvetica-Bold'),
]))
story.append(t2)

# ── 4. Dashboard ──────────────────────────────────────────────────────────────
story.append(PageBreak())
story += seccion_header('4', 'Panel Principal (Dashboard)')
story.append(Paragraph(
    'Al iniciar sesión se muestra el panel principal con un resumen del estado del sistema.',
    estilo_cuerpo))
story.append(Spacer(1, 0.2*cm))
story.append(placeholder_imagen('Panel principal — vista general con estadísticas y menú lateral'))
story.append(Spacer(1, 0.3*cm))

story.append(Paragraph('4.1  Navegación lateral', estilo_h2))
story.append(Paragraph('El menú lateral izquierdo contiene accesos rápidos a todos los módulos:', estilo_cuerpo))
items_nav = [
    ('📊', 'Dashboard', 'Vista general con resumen estadístico.'),
    ('👶', 'Gestantes', 'Gestión de pacientes en estado de gestación.'),
    ('👥', 'Pacientes', 'Lista completa de pacientes del centro.'),
    ('📅', 'Citas', 'Agenda de citas médicas.'),
    ('📋', 'Historial Clínico', 'Historial médico por paciente.'),
    ('📋', 'Programación', 'Control de programación de controles.'),
    ('📊', 'Reportes', 'Generación de reportes estadísticos.'),
    ('💬', 'Mensajes', 'Comunicación interna del sistema.'),
    ('⚙️', 'Configuración', 'Perfil y ajustes personales.'),
]
data_nav = [['Ícono', 'Módulo', 'Descripción']] + [[i, m, d] for i, m, d in items_nav]
t_nav = Table(data_nav, colWidths=[1.2*cm, 4*cm, 9.8*cm])
t_nav.setStyle(TableStyle([
    ('BACKGROUND',    (0,0), (-1,0), AZUL),
    ('TEXTCOLOR',     (0,0), (-1,0), BLANCO),
    ('FONTNAME',      (0,0), (-1,0), 'Helvetica-Bold'),
    ('FONTSIZE',      (0,0), (-1,-1), 9),
    ('ROWBACKGROUNDS',(0,1), (-1,-1), [GRIS_CLARO, BLANCO]),
    ('GRID',          (0,0), (-1,-1), 0.5, GRIS_BORDE),
    ('TOPPADDING',    (0,0), (-1,-1), 5),
    ('BOTTOMPADDING', (0,0), (-1,-1), 5),
    ('LEFTPADDING',   (0,0), (-1,-1), 6),
    ('VALIGN',        (0,0), (-1,-1), 'MIDDLE'),
    ('ALIGN',         (0,0), (0,-1), 'CENTER'),
]))
story.append(t_nav)

story.append(Spacer(1, 0.3*cm))
story.append(Paragraph('4.2  Resumen de estadísticas', estilo_h2))
story.append(Paragraph(
    'El dashboard muestra tarjetas con datos clave: total de gestantes, citas del día, '
    'controles pendientes y alertas de riesgo. Haga clic en cualquier tarjeta para acceder '
    'directamente al módulo correspondiente.', estilo_cuerpo))
story.append(placeholder_imagen('Tarjetas de estadísticas en el dashboard'))

# ── 5. Gestantes ──────────────────────────────────────────────────────────────
story.append(PageBreak())
story += seccion_header('5', 'Gestión de Gestantes')
story.append(Paragraph(
    'Este módulo centraliza el manejo de todas las pacientes gestantes registradas en el sistema.',
    estilo_cuerpo))
story.append(placeholder_imagen('Vista principal de Gestantes — lista con filtros'))
story.append(Spacer(1, 0.3*cm))

story.append(Paragraph('5.1  Filtrar y buscar gestantes', estilo_h2))
story.append(paso(1, 'En la barra de búsqueda escriba el nombre o DNI de la paciente.'))
story.append(paso(2, 'Use el filtro <b>"Semanas de gestación"</b> para acotar por rango.'))
story.append(paso(3, 'Use el filtro <b>"Nivel de riesgo"</b> (Alto / Medio / Bajo) si desea segmentar.'))
story.append(paso(4, 'La tabla se actualiza automáticamente con los resultados.'))
story.append(Spacer(1, 0.2*cm))
story.append(placeholder_imagen('Filtros de búsqueda en Gestantes'))

story.append(Paragraph('5.2  Agregar una nueva gestante', estilo_h2))
story.append(paso(1, 'Haga clic en el botón <b>"+ Agregar Gestante"</b> (parte superior derecha).'))
story.append(paso(2, 'Complete el formulario con los datos de la paciente (campos marcados con * son obligatorios).'))
story.append(paso(3, 'Ingrese la <b>Fecha de Última Menstruación (FUM)</b> para calcular automáticamente las semanas de gestación y el FPP.'))
story.append(paso(4, 'Seleccione el <b>Nivel de Riesgo</b> y el <b>Estado de Controles</b>.'))
story.append(paso(5, 'Haga clic en <b>"Guardar"</b>. Aparecerá una notificación verde de éxito.'))
story.append(Spacer(1, 0.2*cm))
story.append(placeholder_imagen('Formulario de registro de nueva gestante'))

story.append(Paragraph('5.3  Ver detalle de una gestante', estilo_h2))
story.append(paso(1, 'Haga clic en el nombre o en el ícono de detalle de la gestante en la tabla.'))
story.append(paso(2, 'Se abrirá la vista de detalle con todos sus datos clínicos, FPP calculado y semanas de gestación actualizadas.'))
story.append(paso(3, 'Desde aquí puede editar los datos haciendo clic en <b>"Editar perfil"</b>.'))
story.append(Spacer(1, 0.2*cm))
story.append(placeholder_imagen('Vista de detalle de gestante — datos, FPP y semanas'))

story.append(Paragraph('5.4  FPP y semanas de gestación', estilo_h2))
story.append(Paragraph(
    'El sistema calcula automáticamente la <b>Fecha Probable de Parto (FPP)</b> y las semanas de gestación '
    'a partir de la Fecha de Última Menstruación (FUM) usando la regla de Naegele. '
    'Estos valores se actualizan cada vez que se consulta el perfil de la gestante.',
    estilo_cuerpo))
story.append(nota_box('FPP = FUM + 280 días (40 semanas). Si la FUM no está registrada, el FPP no se calcula.', 'tip'))

story.append(Spacer(1, 0.2*cm))
story.append(Paragraph('5.5  Acceder a Suplementos', estilo_h2))
story.append(paso(1, 'En la vista de Gestantes, haga clic en el botón verde <b>"💊 Suplementos"</b>.'))
story.append(paso(2, 'Será redirigido al módulo de Suplementos por Trimestre.'))

# ── 6. Suplementos ────────────────────────────────────────────────────────────
story.append(PageBreak())
story += seccion_header('6', 'Suplementos por Trimestre')
story.append(Paragraph(
    'Permite registrar y hacer seguimiento del cumplimiento de suplementos nutricionales '
    'por trimestre para cada gestante.', estilo_cuerpo))
story.append(placeholder_imagen('Vista de Suplementos — paneles por trimestre'))
story.append(Spacer(1, 0.3*cm))

story.append(Paragraph('6.1  Seleccionar una gestante', estilo_h2))
story.append(paso(1, 'En el selector <b>"Gestante"</b> (parte superior), elija a la paciente de la lista desplegable.'))
story.append(paso(2, 'Los datos y el avance global se cargarán automáticamente.'))

story.append(Paragraph('6.2  Registrar cumplimiento', estilo_h2))
story.append(paso(1, 'Cada trimestre (Primero, Segundo, Tercero) tiene su propio panel.'))
story.append(paso(2, 'Marque el checkbox <b>"Cumplimiento"</b> si la gestante cumple con el régimen del trimestre.'))
story.append(paso(3, 'Marque individualmente cada suplemento que la paciente está tomando.'))
story.append(paso(4, 'Los cambios se guardan automáticamente en la base de datos (indicador "Guardado" en pantalla).'))
story.append(Spacer(1, 0.2*cm))
story.append(placeholder_imagen('Panel de suplementos — checkboxes por trimestre'))

story.append(Paragraph('6.3  Semanas y medicamentos extra', estilo_h2))
story.append(paso(1, 'Seleccione las semanas en que la gestante tomó los suplementos.'))
story.append(paso(2, 'Para agregar un medicamento adicional, escriba el nombre en el campo <b>"Agregar medicamento extra"</b> y presione Enter.'))
story.append(paso(3, 'Para eliminar un extra, haga clic en la <b>"×"</b> junto al nombre.'))
story.append(Spacer(1, 0.2*cm))
story.append(nota_box('El avance global (%) se calcula considerando suplementos marcados, semanas registradas y cumplimiento declarado.', 'info'))
story.append(Spacer(1, 0.3*cm))
story.append(paso(4, 'Para volver a la lista de gestantes, haga clic en <b>"← Volver a Gestantes"</b>.'))

# ── 7. Historial Clínico ──────────────────────────────────────────────────────
story.append(PageBreak())
story += seccion_header('7', 'Historial Clínico')
story.append(Paragraph(
    'Muestra el historial médico completo de un paciente, organizado por tipo de consulta.',
    estilo_cuerpo))
story.append(placeholder_imagen('Vista de Historial Clínico — selector de paciente y tabs'))
story.append(Spacer(1, 0.3*cm))

story.append(Paragraph('7.1  Seleccionar un paciente', estilo_h2))
story.append(paso(1, 'En el selector <b>"Seleccionar Paciente"</b>, elija al paciente de la lista.'))
story.append(paso(2, 'El historial se cargará automáticamente.'))

story.append(Paragraph('7.2  Tabs de consulta', estilo_h2))
story.append(Paragraph('El historial está organizado en tres pestañas:', estilo_cuerpo))
data_tabs = [
    ['Pestaña', 'Contenido'],
    ['Control Gestacional 🤰', 'Controles de embarazo, observaciones, semanas de gestación al momento del control.'],
    ['Medicina General 🏥', 'Consultas generales, diagnóstico, indicaciones y prescripciones.'],
    ['Laboratorio 🧪', 'Resultados de exámenes de laboratorio y procedimientos.'],
]
t_tabs = Table(data_tabs, colWidths=[5.5*cm, 9.5*cm])
t_tabs.setStyle(TableStyle([
    ('BACKGROUND',    (0,0), (-1,0), TEAL),
    ('TEXTCOLOR',     (0,0), (-1,0), BLANCO),
    ('FONTNAME',      (0,0), (-1,0), 'Helvetica-Bold'),
    ('FONTSIZE',      (0,0), (-1,-1), 9),
    ('ROWBACKGROUNDS',(0,1), (-1,-1), [VERDE_CLARO, BLANCO]),
    ('GRID',          (0,0), (-1,-1), 0.5, GRIS_BORDE),
    ('TOPPADDING',    (0,0), (-1,-1), 6),
    ('BOTTOMPADDING', (0,0), (-1,-1), 6),
    ('LEFTPADDING',   (0,0), (-1,-1), 8),
    ('VALIGN',        (0,0), (-1,-1), 'TOP'),
]))
story.append(t_tabs)
story.append(Spacer(1, 0.3*cm))
story.append(placeholder_imagen('Tabs del historial — Control Gestacional seleccionado'))

story.append(Paragraph('7.3  Editar observación de un control', estilo_h2))
story.append(paso(1, 'Solo pueden editarse las observaciones de controles de <b>Programación</b> registrados por el mismo doctor.'))
story.append(paso(2, 'Haga clic en el ícono de edición ✎ junto al registro.'))
story.append(paso(3, 'Modifique el texto en el modal que aparece.'))
story.append(paso(4, 'Haga clic en <b>"Guardar cambios"</b>.'))
story.append(nota_box('Solo se puede editar durante las primeras 24 horas desde el registro del control.', 'warning'))

# ── 8. Pacientes ──────────────────────────────────────────────────────────────
story.append(PageBreak())
story += seccion_header('8', 'Pacientes')
story.append(Paragraph('Gestiona la lista general de pacientes del centro de salud.', estilo_cuerpo))
story.append(placeholder_imagen('Vista de Pacientes — tabla con buscador'))
story.append(Spacer(1, 0.3*cm))

story.append(Paragraph('8.1  Buscar y filtrar', estilo_h2))
story.append(paso(1, 'Use la barra de búsqueda para encontrar pacientes por nombre o DNI.'))
story.append(paso(2, 'Haga clic en una fila para seleccionar al paciente.'))

story.append(Paragraph('8.2  Nuevo paciente', estilo_h2))
story.append(paso(1, 'Haga clic en <b>"Nuevo Paciente +"</b>.'))
story.append(paso(2, 'Complete el formulario (Nombre*, DNI*, Edad* son obligatorios).'))
story.append(paso(3, 'Haga clic en <b>"Guardar Paciente"</b>.'))
story.append(placeholder_imagen('Formulario de nuevo paciente'))

story.append(Paragraph('8.3  Ver historial de un paciente', estilo_h2))
story.append(paso(1, 'En la columna Acciones, haga clic en <b>"Ver Historial →"</b>.'))
story.append(paso(2, 'El sistema lo redirigirá a Historial Clínico con ese paciente preseleccionado.'))

# ── 9. Programación ───────────────────────────────────────────────────────────
story.append(PageBreak())
story += seccion_header('9', 'Programación de Controles')
story.append(Paragraph(
    'Permite programar y registrar controles médicos para las gestantes.',
    estilo_cuerpo))
story.append(placeholder_imagen('Vista de Programación — lista de controles agendados'))
story.append(Spacer(1, 0.3*cm))

story.append(Paragraph('9.1  Agendar un control', estilo_h2))
story.append(paso(1, 'Haga clic en <b>"+ Nuevo Control"</b>.'))
story.append(paso(2, 'Seleccione la paciente y el tipo de control.'))
story.append(paso(3, 'Ingrese la fecha y hora del control.'))
story.append(paso(4, 'Haga clic en <b>"Guardar"</b>.'))

story.append(Paragraph('9.2  Registrar observación en un control', estilo_h2))
story.append(paso(1, 'Ubique el control en la lista y haga clic en el botón de observación.'))
story.append(paso(2, 'Escriba sus observaciones clínicas en el campo de texto.'))
story.append(paso(3, 'Haga clic en <b>"Guardar"</b>. El control quedará vinculado al Historial Clínico del paciente.'))
story.append(nota_box('La observación guardada aparecerá automáticamente en la pestaña "Control Gestacional" del Historial Clínico.', 'tip'))

# ── 10. Reportes ──────────────────────────────────────────────────────────────
story.append(PageBreak())
story += seccion_header('10', 'Reportes')
story.append(Paragraph(
    'Genera reportes estadísticos y resúmenes del estado de las gestantes y controles.',
    estilo_cuerpo))
story.append(placeholder_imagen('Vista de Reportes — gráficos y tablas resumen'))
story.append(Spacer(1, 0.3*cm))
story.append(paso(1, 'Seleccione el tipo de reporte desde el menú de categorías.'))
story.append(paso(2, 'Configure el rango de fechas si aplica.'))
story.append(paso(3, 'Haga clic en <b>"Generar Reporte"</b> para visualizar los resultados.'))
story.append(paso(4, 'Use el botón de impresión (🖨) para imprimir o guardar como PDF.'))

# ── 11. Mensajes ──────────────────────────────────────────────────────────────
story.append(PageBreak())
story += seccion_header('11', 'Mensajes')
story.append(Paragraph('Sistema de comunicación interna entre el personal del centro.', estilo_cuerpo))
story.append(placeholder_imagen('Vista de Mensajes — bandeja de entrada'))
story.append(Spacer(1, 0.3*cm))
story.append(paso(1, 'La bandeja muestra los mensajes recibidos ordenados por fecha.'))
story.append(paso(2, 'Haga clic en un mensaje para ver su contenido completo.'))
story.append(paso(3, 'Para redactar un mensaje, haga clic en <b>"+ Nuevo Mensaje"</b>, seleccione el destinatario y escriba su mensaje.'))
story.append(paso(4, 'Haga clic en <b>"Enviar"</b>.'))

# ── 12. Configuración ─────────────────────────────────────────────────────────
story.append(PageBreak())
story += seccion_header('12', 'Configuración de Perfil')
story.append(Paragraph(
    'Permite actualizar los datos personales y la contraseña del usuario en sesión.',
    estilo_cuerpo))
story.append(placeholder_imagen('Vista de Configuración — formulario de perfil'))
story.append(Spacer(1, 0.3*cm))
story.append(paso(1, 'Acceda desde el menú lateral haciendo clic en <b>"⚙️ Configuración"</b>.'))
story.append(paso(2, 'Actualice su nombre, especialidad, correo u otros datos según se requiera.'))
story.append(paso(3, 'Para cambiar su contraseña, complete los campos <b>"Contraseña actual"</b>, <b>"Nueva contraseña"</b> y <b>"Confirmar contraseña"</b>.'))
story.append(paso(4, 'Haga clic en <b>"Guardar cambios"</b>.'))
story.append(nota_box('La nueva contraseña debe tener al menos 8 caracteres.', 'info'))

# ── 13. Admin ─────────────────────────────────────────────────────────────────
story.append(PageBreak())
story += seccion_header('13', 'Administración del Sistema (Admin)')
story.append(nota_box('Esta sección solo es visible para usuarios con rol de Administrador.', 'warning'))
story.append(Spacer(1, 0.3*cm))

story.append(Paragraph('13.1  Gestión de Usuarios', estilo_h2))
story.append(placeholder_imagen('Vista Admin — Gestión de Usuarios'))
story.append(Spacer(1, 0.2*cm))
story.append(paso(1, 'Acceda desde <b>Admin → Gestión de Usuarios</b> en el menú lateral.'))
story.append(paso(2, 'La tabla muestra todos los usuarios registrados, su rol y estado.'))
story.append(Spacer(1, 0.15*cm))
story.append(Paragraph('<b>Crear usuario:</b>', estilo_h3))
story.append(paso(1, 'Haga clic en <b>"Crear Usuario"</b>.'))
story.append(paso(2, 'Complete: nombre completo, correo, rol, contraseña y confirmar contraseña.'))
story.append(paso(3, 'Haga clic en <b>"Guardar"</b>.'))
story.append(Spacer(1, 0.15*cm))
story.append(Paragraph('<b>Activar / Desactivar usuario:</b>', estilo_h3))
story.append(paso(1, 'Haga clic en el botón de estado en la fila del usuario (Activo / Inactivo).'))
story.append(Spacer(1, 0.15*cm))
story.append(Paragraph('<b>Eliminar usuario:</b>', estilo_h3))
story.append(paso(1, 'Haga clic en el ícono 🗑 de la fila del usuario y confirme la acción.'))
story.append(Spacer(1, 0.15*cm))
story.append(Paragraph('<b>Registro de auditoría:</b>', estilo_h3))
story.append(paso(1, 'Haga clic en la pestaña <b>"Registro de Auditoría"</b> para ver un historial de acciones realizadas en el sistema.'))
story.append(Spacer(1, 0.2*cm))
story.append(placeholder_imagen('Vista Admin — Registro de Auditoría'))

story.append(Paragraph('13.2  Gestión de Roles', estilo_h2))
story.append(placeholder_imagen('Vista Admin — Gestión de Roles y Permisos'))
story.append(Spacer(1, 0.2*cm))
story.append(paso(1, 'Acceda desde <b>Admin → Gestión de Roles</b>.'))
story.append(paso(2, 'Para crear un rol, ingrese el nombre y descripción y haga clic en <b>"Crear Rol"</b>.'))
story.append(paso(3, 'Para eliminar un rol, haga clic en el ícono 🗑 junto al rol.'))
story.append(nota_box('No puede eliminar un rol que tiene usuarios asignados.', 'warning'))

# ── 14. Cierre de sesión ──────────────────────────────────────────────────────
story.append(PageBreak())
story += seccion_header('14', 'Cierre de Sesión')
story.append(Paragraph(
    'Por seguridad, cierre su sesión siempre al terminar de usar el sistema.',
    estilo_cuerpo))
story.append(paso(1, 'En el menú lateral, desplácese hasta la parte inferior.'))
story.append(paso(2, 'Haga clic en <b>"🚪 Cerrar Sesión"</b>.'))
story.append(paso(3, 'Confirme la acción en el cuadro de diálogo.'))
story.append(paso(4, 'El sistema lo redirigirá a la pantalla de inicio de sesión.'))
story.append(Spacer(1, 0.3*cm))
story.append(nota_box('Si cierra el navegador sin cerrar sesión, la sesión puede persistir en el dispositivo. Se recomienda siempre usar el botón de cierre de sesión.', 'warning'))

# ── 15. FAQ ───────────────────────────────────────────────────────────────────
story.append(PageBreak())
story += seccion_header('15', 'Preguntas Frecuentes (FAQ)')
faqs = [
    ('¿Puedo acceder desde mi celular?',
     'Sí, el sistema es responsive. Sin embargo, la experiencia óptima es desde una computadora de escritorio o laptop.'),
    ('¿Por qué no puedo ver el módulo Admin?',
     'El módulo Admin solo es visible para usuarios con rol de Administrador. Contacte al administrador para solicitar el acceso.'),
    ('¿Qué hago si olvido mi contraseña?',
     'Contacte al administrador del sistema. Desde Admin → Gestión de Usuarios puede establecer una nueva contraseña.'),
    ('¿El FPP se actualiza automáticamente?',
     'Sí, cada vez que consulta el perfil de una gestante el sistema recalcula las semanas de gestación y el FPP en tiempo real a partir de la FUM registrada.'),
    ('¿Puedo editar una observación de historial?',
     'Solo puede editar observaciones provenientes de la Programación, registradas por usted, dentro de las primeras 24 horas.'),
    ('¿Los suplementos se guardan automáticamente?',
     'Sí, los cambios en suplementos se auto-guardan. El indicador "Guardado" confirma que los datos fueron almacenados.'),
    ('¿Qué significa el indicador de riesgo en Gestantes?',
     'Alto: requiere seguimiento prioritario. Medio: seguimiento regular. Bajo: evolución normal.'),
]
for pregunta, respuesta in faqs:
    story.append(KeepTogether([
        Paragraph(f'❓  {pregunta}', estilo_h3),
        Paragraph(respuesta, estilo_cuerpo),
        Spacer(1, 0.15*cm),
    ]))

# ── CONSTRUCCIÓN DEL DOCUMENTO ────────────────────────────────────────────────
doc = SimpleDocTemplate(
    OUTPUT,
    pagesize=A4,
    leftMargin=2*cm, rightMargin=2*cm,
    topMargin=2.5*cm, bottomMargin=2.5*cm,
    title='Manual de Usuario — Sistema de Control Prenatal',
    author='Centro de Salud',
)

# Primera página: portada personalizada sin encabezado/pie
# Resto de páginas: con encabezado y pie
doc.build(
    story,
    onFirstPage=portada(),
    onLaterPages=on_page,
)

print(f'PDF generado: {os.path.abspath(OUTPUT)}')
