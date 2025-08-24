import { Component } from "@angular/core";
import { FormGroup, FormControl, Validators } from "@angular/forms";
import { questionnaire } from "../../home-page/home-page/questionnaire_full";
import { ScorePdfMappingService } from "../../services/score-pdf-mapping/score-pdf-mapping.service";
import { DomSanitizer } from "@angular/platform-browser";
import { assessmentOptions } from "src/app/data/classifications";
import { HttpClient } from "@angular/common/http";

@Component({
  selector: "app-questionaire-page",
  templateUrl: "./questionaire-page.component.html",
  styleUrls: ["./questionaire-page.component.scss"],
})
export class QuestionairePageComponent {
  questions: any[] = questionnaire;
  assessmentOptionsArr = assessmentOptions;
  pdfContent: any;
  structuredContent: any;
  overview: any;
  scores: any;
  questionsForm: FormGroup;
  responseTypeOptions = ["html", "json"];

  constructor(
    private scorePdfMappingService: ScorePdfMappingService,
    private sanitizer: DomSanitizer,
    private http: HttpClient
  ) {
    this.questionsForm = new FormGroup({
      gender: new FormControl(null, Validators.required),
      ageRange: new FormControl(null, Validators.required),
      language: new FormControl(null, Validators.required),
      class: new FormControl(null, Validators.required),
      responseType: new FormControl("html", Validators.required),
    });
    // Ensure questions is defined before iterating1
    (this.questions ?? []).forEach((q) => {
      this.questionsForm.addControl(
        `question_${q.id}`,
        new FormControl(1, Validators.required)
      );
    });
  }

  /**
   * Collects form responses, builds the payload, selects the endpoint based on
   * the response type (html/json), posts to the backend, and updates component state.
   *
   * @returns Array of answer objects used in the request body.
   */
  getQuestionResponses(): { value: number; behaviorArea: "L" | "S" | "R" }[] {
    const responses = this.collectResponses();
    const payload = this.buildPayload(responses);
    const isJson = this.isJsonResponse();
    const endpoint = this.endpointForResponseType(isJson);
    this.resetOutputs();
    this.postContent(endpoint, payload, isJson);
    return responses;
  }

  /**
   * Iterates over all questions and reads the corresponding form control values.
   *
   * @returns Array of response entries with numeric value and behavior area key.
   */
  private collectResponses(): {
    value: number;
    behaviorArea: "L" | "S" | "R";
  }[] {
    const responses: { value: number; behaviorArea: "L" | "S" | "R" }[] = [];
    (this.questions ?? []).forEach((q: any) => {
      const control = this.questionsForm.get(`question_${q.id}`);
      if (control) {
        responses.push({
          value: control.value,
          behaviorArea: q.behaviorArea as "L" | "S" | "R",
        });
      }
    });
    return responses;
  }

  /**
   * Builds the request payload expected by the backend scoring/content endpoints.
   *
   * @param responses The collected question responses.
   * @returns The payload including language, ageRange, gender, class, and responseArray.
   */
  private buildPayload(
    responses: { value: number; behaviorArea: "L" | "S" | "R" }[]
  ) {
    const {
      language,
      ageRange,
      gender,
      class: selectedClass,
    } = this.questionsForm.value;
    return {
      language,
      ageRange,
      gender,
      class: selectedClass,
      responseArray: responses,
    };
  }

  /**
   * Indicates whether the selected responseType is JSON.
   *
   * @returns True if responseType === 'json'; otherwise false.
   */
  private isJsonResponse(): boolean {
    return this.questionsForm.value.responseType === "json";
  }

  /**
   * Resolves the API endpoint based on the desired response type.
   *
   * @param isJson Whether to request structured JSON content.
   * @returns The endpoint string: '/api/content/structured' or '/api/content/html'.
   */
  private endpointForResponseType(isJson: boolean): string {
    return isJson ? "/api/content/structured" : "/api/content/html";
  }

  /**
   * Clears prior content and scores displayed in the UI before a new request.
   */
  private resetOutputs(): void {
    this.pdfContent = null;
    this.structuredContent = null;
    this.scores = null;
  }

  /**
   * Sends the request to the backend and delegates response handling.
   *
   * @param endpoint Target API endpoint.
   * @param payload Request body conforming to backend schema.
   * @param isJson Whether the expected response is structured JSON.
   */
  private postContent(endpoint: string, payload: any, isJson: boolean): void {
    this.http.post(endpoint, payload).subscribe({
      next: (response: any) => {
        console.log(response);
        this.handleApiResponse(response, isJson);
      },
      error: (error) => this.handleApiError(error),
    });
  }

  /**
   * Updates component state from the backend response based on the response type.
   *
   * @param response The API response containing scores and content.
   * @param isJson Whether to treat the content as structured JSON.
   */
  private handleApiResponse(response: any, isJson: boolean): void {
    this.scores = response?.scores;
    if (isJson) {
      this.structuredContent = response?.content;
      this.overview = response?.overview
      console.log(this.structuredContent);
    } else {
      const htmlJoined = Array.isArray(response?.content)
        ? response.content.join("")
        : "";
      this.pdfContent = this.sanitizer.bypassSecurityTrustHtml(
        response?.content
      );
    }
  }

  /**
   * Handles HTTP errors for content requests.
   *
   * @param error Error object from the HTTP client.
   */
  private handleApiError(error: any): void {
    console.error("Error fetching content:", error);
  }
}
